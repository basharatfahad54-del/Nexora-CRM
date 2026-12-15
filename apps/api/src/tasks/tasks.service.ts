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
import { TaskQueryDto } from './dto/task-query.dto';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';

const TASK_INCLUDE = {
  lead: { select: { id: true, name: true, status: true } },
  contact: { select: { id: true, firstName: true, lastName: true } },
  company: { select: { id: true, name: true } },
  deal: { select: { id: true, title: true, status: true } },
  assignedTo: { select: { id: true, name: true, email: true } },
} satisfies Prisma.TaskInclude;

@Injectable()
export class TasksService {
  constructor(private readonly prisma: PrismaService) {}

  private isPrivileged(user: AuthUser): boolean {
    return user.role === 'ADMIN' || user.role === 'SALES_MANAGER';
  }

  private scope(user: AuthUser): Prisma.TaskWhereInput {
    return ownershipWhere(user, 'assignedToId') as Prisma.TaskWhereInput;
  }

  private findScoped(user: AuthUser, id: string) {
    return this.prisma.task.findFirst({
      where: { id, ...this.scope(user) },
      include: TASK_INCLUDE,
    });
  }

  private async resolveAssigneeId(user: AuthUser, assigneeId?: string): Promise<string> {
    if (!assigneeId) return user.id;

    if (!this.isPrivileged(user)) {
      throw new ForbiddenException(
        'Sales representatives cannot assign a task to another user',
      );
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

  async findAll(user: AuthUser, query: TaskQueryDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const search = query.search?.trim();
    const where: Prisma.TaskWhereInput = {
      ...this.scope(user),
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: 'insensitive' } },
              { lead: { name: { contains: search, mode: 'insensitive' } } },
              { contact: { firstName: { contains: search, mode: 'insensitive' } } },
              { company: { name: { contains: search, mode: 'insensitive' } } },
              { deal: { title: { contains: search, mode: 'insensitive' } } },
            ],
          }
        : {}),
      ...(query.archived ? { archivedAt: { not: null } } : { archivedAt: null }),
    };
    const orderBy = {
      [query.sortBy ?? 'createdAt']: query.sortOrder ?? 'desc',
    } as Prisma.TaskOrderByWithRelationInput;

    const [items, total] = await Promise.all([
      this.prisma.task.findMany({
        where,
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: TASK_INCLUDE,
      }),
      this.prisma.task.count({ where }),
    ]);

    return paginated(items, total, page, pageSize);
  }

  async findOne(user: AuthUser, id: string) {
    const task = await this.findScoped(user, id);
    if (!task) throw new NotFoundException('Task not found');
    return task;
  }

  async create(user: AuthUser, dto: CreateTaskDto) {
    const title = dto.title.trim();
    if (!title) {
      throw new BadRequestException('Task title is required');
    }

    const assigneeId = await this.resolveAssigneeId(user, dto.assignedToId);

    return this.prisma.task.create({
      data: {
        title,
        description: dto.description,
        dueAt: dto.dueAt ? new Date(dto.dueAt) : null,
        status: dto.status ?? 'PENDING',
        assignedToId: assigneeId,
        leadId: dto.leadId,
        contactId: dto.contactId,
        companyId: dto.companyId,
        dealId: dto.dealId,
      },
      include: TASK_INCLUDE,
    });
  }

  async update(user: AuthUser, id: string, dto: UpdateTaskDto) {
    const existing = await this.findScoped(user, id);
    if (!existing) throw new NotFoundException('Task not found');

    if (dto.title !== undefined && dto.title.trim() === '') {
      throw new BadRequestException('Task title cannot be empty');
    }

    const assigneeId = dto.assignedToId
      ? await this.resolveAssigneeId(user, dto.assignedToId)
      : existing.assignedToId;

    const data: Prisma.TaskUpdateInput = {};
    if (dto.title !== undefined) data.title = dto.title.trim();
    if (dto.description !== undefined) data.description = dto.description;
    if (dto.dueAt !== undefined) data.dueAt = dto.dueAt ? new Date(dto.dueAt) : null;
    if (dto.status !== undefined) data.status = dto.status;
    if (dto.assignedToId !== undefined) {
      data.assignedTo = { connect: { id: assigneeId } };
    }
    if (dto.leadId !== undefined) data.lead = dto.leadId ? { connect: { id: dto.leadId } } : { disconnect: true };
    if (dto.contactId !== undefined) data.contact = dto.contactId ? { connect: { id: dto.contactId } } : { disconnect: true };
    if (dto.companyId !== undefined) data.company = dto.companyId ? { connect: { id: dto.companyId } } : { disconnect: true };
    if (dto.dealId !== undefined) data.deal = dto.dealId ? { connect: { id: dto.dealId } } : { disconnect: true };

    return this.prisma.task.update({
      where: { id },
      data,
      include: TASK_INCLUDE,
    });
  }

  async archive(user: AuthUser, id: string) {
    await this.findScoped(user, id);
    return this.prisma.task.update({
      where: { id },
      data: { archivedAt: new Date() },
      include: TASK_INCLUDE,
    });
  }

  async restore(user: AuthUser, id: string) {
    await this.findScoped(user, id);
    return this.prisma.task.update({
      where: { id },
      data: { archivedAt: null },
      include: TASK_INCLUDE,
    });
  }

  async complete(user: AuthUser, id: string) {
    await this.findScoped(user, id);
    return this.prisma.task.update({
      where: { id },
      data: {
        status: 'COMPLETED',
        completedAt: new Date(),
      },
      include: TASK_INCLUDE,
    });
  }

  async cancel(user: AuthUser, id: string) {
    await this.findScoped(user, id);
    return this.prisma.task.update({
      where: { id },
      data: {
        status: 'CANCELLED',
      },
      include: TASK_INCLUDE,
    });
  }
}