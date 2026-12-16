import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
  Injectable,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AuthUser } from '../common/interfaces/auth-user';
import { ownershipWhere, paginated } from '../common/scope';
import { PrismaService } from '../prisma/prisma.service';
import { LeadQueryDto } from './dto/lead-query.dto';
import { CreateLeadDto } from './dto/create-lead.dto';
import { UpdateLeadDto } from './dto/update-lead.dto';

const LEAD_INCLUDE = {
  assignedTo: { select: { id: true, name: true, email: true } },
  company: { select: { id: true, name: true } },
  _count: { select: { tasks: true, activities: true, deals: true } },
} satisfies Prisma.LeadInclude;

@Injectable()
export class LeadsService {
  constructor(private readonly prisma: PrismaService) {}

  private isPrivileged(user: AuthUser): boolean {
    return user.role === 'ADMIN' || user.role === 'SALES_MANAGER';
  }

  private scope(user: AuthUser): Prisma.LeadWhereInput {
    return ownershipWhere(user, 'assignedToId') as Prisma.LeadWhereInput;
  }

  private async resolveAssigneeId(user: AuthUser, assigneeId?: string): Promise<string> {
    if (!assigneeId) return user.id;

    if (!this.isPrivileged(user)) {
      throw new ForbiddenException('Sales representatives cannot assign a lead to another user');
    }

    const assignee = await this.prisma.user.findUnique({
      where: { id: assigneeId },
      select: { id: true, isActive: true },
    });
    if (!assignee || !assignee.isActive) {
      throw new BadRequestException('Assignee must be an active user');
    }
    return assigneeId;
  }

  private async assertUniqueName(name: string, excludeId?: string): Promise<void> {
    const duplicate = await this.prisma.lead.findFirst({
      where: {
        name: { equals: name.trim(), mode: 'insensitive' },
        archivedAt: null,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { id: true },
    });
    if (duplicate) {
      throw new ConflictException('A lead with this name already exists');
    }
  }

  private findScoped(user: AuthUser, id: string) {
    return this.prisma.lead.findFirst({
      where: { id, ...this.scope(user) },
      include: LEAD_INCLUDE,
    });
  }

  async findAll(user: AuthUser, query: LeadQueryDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const search = query.search?.trim();
    const where: Prisma.LeadWhereInput = {
      ...this.scope(user),
      ...(query.archived ? { archivedAt: { not: null } } : { archivedAt: null }),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { email: { contains: search, mode: 'insensitive' } },
              { companyName: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const orderBy = {
      [query.sortBy ?? 'createdAt']: query.sortOrder ?? 'desc',
    } as Prisma.LeadOrderByWithRelationInput;

    const [items, total] = await Promise.all([
      this.prisma.lead.findMany({
        where,
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: LEAD_INCLUDE,
      }),
      this.prisma.lead.count({ where }),
    ]);

    return paginated(items, total, page, pageSize);
  }

  async findOne(user: AuthUser, id: string) {
    const lead = await this.findScoped(user, id);
    if (!lead) throw new NotFoundException('Lead not found');
    return lead;
  }

  async create(user: AuthUser, dto: CreateLeadDto) {
    const name = dto.name.trim();
    await this.assertUniqueName(name);
    const assigneeId = await this.resolveAssigneeId(user, dto.assignedToId);

    return this.prisma.lead.create({
      data: {
        name,
        email: dto.email,
        phone: dto.phone,
        companyName: dto.companyName,
        companyId: dto.companyId,
        source: dto.source ?? 'MANUAL',
        status: dto.status ?? 'NEW',
        priority: dto.priority ?? 'MEDIUM',
        assignedToId: assigneeId,
        notes: dto.notes,
      },
      include: LEAD_INCLUDE,
    });
  }

  async update(user: AuthUser, id: string, dto: UpdateLeadDto) {
    const existing = await this.findScoped(user, id);
    if (!existing) throw new NotFoundException('Lead not found');
    if (dto.name !== undefined) await this.assertUniqueName(dto.name, id);

    const previousStatus = existing.status;
    const data: Prisma.LeadUpdateInput = {};
    if (dto.name !== undefined) data.name = dto.name.trim();
    if (dto.email !== undefined) data.email = dto.email;
    if (dto.phone !== undefined) data.phone = dto.phone;
    if (dto.companyName !== undefined) data.companyName = dto.companyName;
    if (dto.companyId !== undefined) data.company = dto.companyId ? { connect: { id: dto.companyId } } : { disconnect: true };
    if (dto.source !== undefined) data.source = dto.source;
    if (dto.status !== undefined) data.status = dto.status;
    if (dto.priority !== undefined) data.priority = dto.priority;
    if (dto.assignedToId !== undefined) {
      const assigneeId = await this.resolveAssigneeId(user, dto.assignedToId);
      data.assignedTo = { connect: { id: assigneeId } };
    }

    const updated = await this.prisma.lead.update({
      where: { id },
      data,
      include: LEAD_INCLUDE,
    });

    // Automation: Qualified lead → follow-up task (duplicate-safe via notification dedupeKey)
    if (dto.status === 'QUALIFIED' && previousStatus !== 'QUALIFIED') {
      const dedupeKey = `lead-qualified-followup:${id}`;
      const assigneeId = updated.assignedToId ?? user.id;
      try {
        await this.prisma.$transaction(async (tx) => {
          await tx.notification.create({
            data: {
              userId: assigneeId,
              type: 'automation.followup_task',
              title: 'Follow-up task created',
              body: `A follow-up task was created for qualified lead "${updated.name}".`,
              entityType: 'lead',
              entityId: id,
              dedupeKey,
            },
          });
          await tx.task.create({
            data: {
              title: `Follow up: ${updated.name}`,
              description: 'Automated follow-up task created when lead was qualified.',
              dueAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
              status: 'PENDING',
              assignedToId: assigneeId,
              leadId: id,
            },
          });
        });
      } catch (error) {
        if (
          !(error instanceof Prisma.PrismaClientKnownRequestError) ||
          error.code !== 'P2002'
        ) {
          throw error;
        }
      }
    }

    return updated;
  }

  async archive(user: AuthUser, id: string) {
    await this.findScoped(user, id);
    return this.prisma.lead.update({
      where: { id },
      data: { archivedAt: new Date() },
      include: LEAD_INCLUDE,
    });
  }

  async restore(user: AuthUser, id: string) {
    await this.findScoped(user, id);
    return this.prisma.lead.update({
      where: { id },
      data: { archivedAt: null },
      include: LEAD_INCLUDE,
    });
  }
}
