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
import { DealQueryDto } from './dto/deal-query.dto';
import { CreateDealDto } from './dto/create-deal.dto';
import { UpdateDealDto } from './dto/update-deal.dto';

const DEAL_INCLUDE = {
  lead: { select: { id: true, name: true, status: true } },
  company: { select: { id: true, name: true } },
  contact: { select: { id: true, firstName: true, lastName: true } },
  pipeline: { select: { id: true, name: true, isDefault: true } },
  stage: { select: { id: true, name: true, position: true, isWon: true, isLost: true } },
  owner: { select: { id: true, name: true, email: true } },
  _count: { select: { tasks: true, activities: true } },
} satisfies Prisma.DealInclude;

@Injectable()
export class DealsService {
  constructor(private readonly prisma: PrismaService) {}

  private isPrivileged(user: AuthUser): boolean {
    return user.role === 'ADMIN' || user.role === 'SALES_MANAGER';
  }

  private scope(user: AuthUser): Prisma.DealWhereInput {
    return ownershipWhere(user, 'ownerId') as Prisma.DealWhereInput;
  }

  private async resolveOwnerId(user: AuthUser, ownerId?: string): Promise<string> {
    if (!ownerId) return user.id;

    if (!this.isPrivileged(user)) {
      throw new ForbiddenException(
        'Sales representatives cannot assign a deal to another user',
      );
    }

    const owner = await this.prisma.user.findUnique({
      where: { id: ownerId },
      select: { id: true, isActive: true },
    });
    if (!owner || !owner.isActive) {
      throw new BadRequestException('Owner must be an active user');
    }
    return ownerId;
  }

  private async resolveStageId(stageId: string): Promise<string> {
    const stage = await this.prisma.pipelineStage.findUnique({
      where: { id: stageId },
    });
    if (!stage) {
      throw new BadRequestException('Stage not found');
    }
    return stageId;
  }

  private async resolvePipelineId(pipelineId: string): Promise<string> {
    const pipeline = await this.prisma.pipeline.findUnique({
      where: { id: pipelineId },
    });
    if (!pipeline) {
      throw new BadRequestException('Pipeline not found');
    }
    return pipelineId;
  }

  private async assertUniqueTitle(
    title: string,
    excludeId?: string,
  ): Promise<void> {
    const duplicate = await this.prisma.deal.findFirst({
      where: {
        title: { equals: title.trim(), mode: 'insensitive' },
        archivedAt: null,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { id: true },
    });
    if (duplicate) {
      throw new ConflictException('A deal with this title already exists');
    }
  }

  private findScoped(user: AuthUser, id: string) {
    return this.prisma.deal.findFirst({
      where: { id, ...this.scope(user) },
      include: DEAL_INCLUDE,
    });
  }

  async findAll(user: AuthUser, query: DealQueryDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const search = query.search?.trim();
    const where: Prisma.DealWhereInput = {
      ...this.scope(user),
      ...(query.archived ? { archivedAt: { not: null } } : { archivedAt: null }),
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: 'insensitive' } },
              { lead: { name: { contains: search, mode: 'insensitive' } } },
              { company: { name: { contains: search, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };
    const orderBy = {
      [query.sortBy ?? 'createdAt']: query.sortOrder ?? 'desc',
    } as Prisma.DealOrderByWithRelationInput;

    const [items, total] = await Promise.all([
      this.prisma.deal.findMany({
        where,
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: DEAL_INCLUDE,
      }),
      this.prisma.deal.count({ where }),
    ]);

    return paginated(items, total, page, pageSize);
  }

  async findOne(user: AuthUser, id: string) {
    const deal = await this.findScoped(user, id);
    if (!deal) throw new NotFoundException('Deal not found');
    return deal;
  }

  async create(user: AuthUser, dto: CreateDealDto) {
    const title = dto.title.trim();
    await this.assertUniqueTitle(title);
    const ownerId = await this.resolveOwnerId(user, dto.ownerId);
    const stageId = await this.resolveStageId(dto.stageId);
    const pipelineId = await this.resolvePipelineId(dto.pipelineId);

    return this.prisma.deal.create({
      data: {
        title,
        leadId: dto.leadId,
        companyId: dto.companyId,
        contactId: dto.contactId,
        pipelineId,
        stageId,
        amount: dto.amount,
        currencyCode: dto.currencyCode,
        expectedCloseDate: dto.expectedCloseDate,
        ownerId,
        status: dto.status ?? 'OPEN',
        notes: dto.notes,
      },
      include: DEAL_INCLUDE,
    });
  }

  async update(user: AuthUser, id: string, dto: UpdateDealDto) {
    await this.findScoped(user, id);

    if (dto.title !== undefined) await this.assertUniqueTitle(dto.title, id);

    // pipelineId and stageId are required in the Deal model, must be provided
    if (!dto.pipelineId) {
      throw new BadRequestException('pipelineId is required');
    }
    if (!dto.stageId) {
      throw new BadRequestException('stageId is required');
    }

    const pipelineId = await this.resolvePipelineId(dto.pipelineId);
    const stageId = await this.resolveStageId(dto.stageId);

    const data: Prisma.DealUpdateInput = {};
    if (dto.title !== undefined) data.title = dto.title.trim();
    if (dto.leadId !== undefined) data.lead = dto.leadId ? { connect: { id: dto.leadId } } : { disconnect: true };
    if (dto.companyId !== undefined) data.company = dto.companyId ? { connect: { id: dto.companyId } } : { disconnect: true };
    if (dto.contactId !== undefined) data.contact = dto.contactId ? { connect: { id: dto.contactId } } : { disconnect: true };
    data.pipeline = { connect: { id: pipelineId } };
    data.stage = { connect: { id: stageId } };
    if (dto.amount !== undefined) data.amount = dto.amount;
    if (dto.currencyCode !== undefined) data.currencyCode = dto.currencyCode;
    if (dto.expectedCloseDate !== undefined) data.expectedCloseDate = dto.expectedCloseDate;
    if (dto.ownerId !== undefined) {
      const ownerId = await this.resolveOwnerId(user, dto.ownerId);
      data.owner = { connect: { id: ownerId } };
    }
    if (dto.status !== undefined) data.status = dto.status;
    if (dto.notes !== undefined) data.notes = dto.notes;

    return this.prisma.deal.update({
      where: { id },
      data,
      include: DEAL_INCLUDE,
    });
  }

  async archive(user: AuthUser, id: string) {
    await this.findScoped(user, id);
    return this.prisma.deal.update({
      where: { id },
      data: { archivedAt: new Date() },
      include: DEAL_INCLUDE,
    });
  }

  async restore(user: AuthUser, id: string) {
    await this.findScoped(user, id);
    return this.prisma.deal.update({
      where: { id },
      data: { archivedAt: null },
      include: DEAL_INCLUDE,
    });
  }

  async changeStage(
    user: AuthUser,
    dealId: string,
    toStageId: string,
    note?: string,
  ) {
    const deal = await this.findScoped(user, dealId);
    if (!deal) throw new NotFoundException('Deal not found');

    const toStage = await this.prisma.pipelineStage.findUnique({
      where: { id: toStageId },
    });
    if (!toStage) {
      throw new BadRequestException('Target stage not found');
    }

    // Create stage history entry
    await this.prisma.dealStageHistory.create({
      data: {
        dealId,
        fromStageId: deal.stageId,
        toStageId,
        changedById: user.id,
        note,
      },
    });

    // Update the deal's stage
    return this.prisma.deal.update({
      where: { id: dealId },
      data: { stage: { connect: { id: toStageId } } },
      include: DEAL_INCLUDE,
    });
  }
}