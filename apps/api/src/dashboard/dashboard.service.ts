import { Injectable } from '@nestjs/common';
import { Prisma, DealStatus, TaskStatus } from '@prisma/client';
import { AuthUser } from '../common/interfaces/auth-user';
import { ownershipWhere } from '../common/scope';
import { PrismaService } from '../prisma/prisma.service';
import { DashboardQueryDto } from './dto/dashboard-query.dto';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async publicPreview() {
    const [summary, pipeline, taskSummary, leads, deals, activities] = await Promise.all([
      this.publicSummary(),
      this.publicPipeline(),
      this.publicTasks(),
      this.prisma.lead.findMany({
        where: { archivedAt: null },
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: {
          id: true,
          name: true,
          companyName: true,
          status: true,
          createdAt: true,
          email: true,
        },
      }),
      this.prisma.deal.findMany({
        where: { archivedAt: null },
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: {
          id: true,
          title: true,
          amount: true,
          status: true,
          expectedCloseDate: true,
          company: { select: { name: true } },
          stage: { select: { name: true } },
        },
      }),
      this.prisma.activity.findMany({
        orderBy: { createdAt: 'desc' },
        take: 6,
        select: {
          id: true,
          type: true,
          subject: true,
          createdAt: true,
          actor: { select: { name: true } },
          lead: { select: { name: true } },
          deal: { select: { title: true } },
        },
      }),
    ]);

    return {
      summary,
      pipeline,
      taskSummary,
      leads,
      deals,
      activities,
    };
  }

  private async publicSummary() {
    const leadWhere: Prisma.LeadWhereInput = { archivedAt: null };
    const dealWhere: Prisma.DealWhereInput = { archivedAt: null };
    const taskWhere: Prisma.TaskWhereInput = { archivedAt: null };
    const [totalLeads, qualifiedLeads, convertedLeads, leadStatusGroups, leadSourceGroups, activeDeals, pipelineAgg, wonAgg, pendingTasks] =
      await Promise.all([
        this.prisma.lead.count({ where: leadWhere }),
        this.prisma.lead.count({ where: { ...leadWhere, status: 'QUALIFIED' } }),
        this.prisma.lead.count({ where: { ...leadWhere, status: 'CONVERTED' } }),
        this.prisma.lead.groupBy({ by: ['status'], where: leadWhere, _count: { _all: true } }),
        this.prisma.lead.groupBy({ by: ['source'], where: leadWhere, _count: { _all: true } }),
        this.prisma.deal.count({ where: { ...dealWhere, status: DealStatus.OPEN } }),
        this.prisma.deal.aggregate({ where: { ...dealWhere, status: DealStatus.OPEN }, _sum: { amount: true } }),
        this.prisma.deal.aggregate({ where: { ...dealWhere, status: DealStatus.WON }, _sum: { amount: true } }),
        this.prisma.task.count({ where: { ...taskWhere, status: TaskStatus.PENDING } }),
      ]);
    return {
      totalLeads,
      qualifiedLeads,
      convertedLeads,
      conversionRate: totalLeads > 0 ? Math.round((convertedLeads / totalLeads) * 1000) / 10 : 0,
      leadsByStatus: leadStatusGroups.map(({ status, _count }) => ({ status, count: _count._all })).sort((a, b) => b.count - a.count),
      leadsBySource: leadSourceGroups.map(({ source, _count }) => ({ source, count: _count._all })).sort((a, b) => b.count - a.count),
      activeDeals,
      pipelineValue: pipelineAgg._sum.amount?.toNumber() ?? 0,
      wonRevenue: wonAgg._sum.amount?.toNumber() ?? 0,
      pendingTasks,
    };
  }

  private async publicPipeline() {
    const pipeline = await this.prisma.pipeline.findFirst({
      where: { isDefault: true },
      include: { stages: { orderBy: { position: 'asc' } } },
    });
    if (!pipeline) return { pipeline: null, stages: [] };
    const stages = await Promise.all(pipeline.stages.map(async (stage) => {
      const [count, agg] = await Promise.all([
        this.prisma.deal.count({ where: { archivedAt: null, status: DealStatus.OPEN, pipelineId: pipeline.id, stageId: stage.id } }),
        this.prisma.deal.aggregate({ where: { archivedAt: null, status: DealStatus.OPEN, pipelineId: pipeline.id, stageId: stage.id }, _sum: { amount: true } }),
      ]);
      return { stageId: stage.id, name: stage.name, position: stage.position, isWon: stage.isWon, isLost: stage.isLost, count, value: agg._sum.amount?.toNumber() ?? 0 };
    }));
    return { pipeline: { id: pipeline.id, name: pipeline.name }, stages };
  }

  private async publicTasks() {
    const where: Prisma.TaskWhereInput = { archivedAt: null };
    const [pending, completed, cancelled, overdue] = await Promise.all([
      this.prisma.task.count({ where: { ...where, status: TaskStatus.PENDING } }),
      this.prisma.task.count({ where: { ...where, status: TaskStatus.COMPLETED } }),
      this.prisma.task.count({ where: { ...where, status: TaskStatus.CANCELLED } }),
      this.prisma.task.count({ where: { ...where, status: TaskStatus.PENDING, dueAt: { lt: new Date() } } }),
    ]);
    return { pending, completed, cancelled, overdue };
  }

  private isPrivileged(user: AuthUser): boolean {
    return user.role === 'ADMIN' || user.role === 'SALES_MANAGER';
  }

  private dateRangeFilter(from?: string, to?: string): { gte?: Date; lte?: Date } | undefined {
    if (!from && !to) return undefined;
    const range: { gte?: Date; lte?: Date } = {};
    if (from) range.gte = new Date(from);
    if (to) range.lte = new Date(to);
    return range;
  }

  async summary(user: AuthUser, query: DashboardQueryDto) {
    const dateRange = this.dateRangeFilter(query.from, query.to);

    // Leads
    const leadWhere: Prisma.LeadWhereInput = {
      archivedAt: null,
      ...((this.isPrivileged(user) ? {} : { assignedToId: user.id }) as Prisma.LeadWhereInput),
      ...(dateRange ? { createdAt: dateRange } : {}),
    };
    const [totalLeads, qualifiedLeads, convertedLeads, leadStatusGroups, leadSourceGroups] = await Promise.all([
      this.prisma.lead.count({ where: leadWhere }),
      this.prisma.lead.count({ where: { ...leadWhere, status: 'QUALIFIED' } }),
      this.prisma.lead.count({ where: { ...leadWhere, status: 'CONVERTED' } }),
      this.prisma.lead.groupBy({
        by: ['status'],
        where: leadWhere,
        _count: { _all: true },
      }),
      this.prisma.lead.groupBy({
        by: ['source'],
        where: leadWhere,
        _count: { _all: true },
      }),
    ]);
    const conversionRate = totalLeads > 0 ? Math.round((convertedLeads / totalLeads) * 1000) / 10 : 0;

    // Deals
    const dealWhereBase: Prisma.DealWhereInput = {
      archivedAt: null,
      ...((this.isPrivileged(user) ? {} : { ownerId: user.id }) as Prisma.DealWhereInput),
    };
    const [activeDeals, pipelineAgg, wonAgg] = await Promise.all([
      this.prisma.deal.count({ where: { ...dealWhereBase, status: DealStatus.OPEN } }),
      this.prisma.deal.aggregate({
        where: { ...dealWhereBase, status: DealStatus.OPEN },
        _sum: { amount: true },
      }),
      this.prisma.deal.aggregate({
        where: {
          ...dealWhereBase,
          status: DealStatus.WON,
          ...(dateRange ? { updatedAt: dateRange } : {}),
        },
        _sum: { amount: true },
      }),
    ]);

    // Tasks
    const taskWhereBase: Prisma.TaskWhereInput = {
      archivedAt: null,
      ...((this.isPrivileged(user) ? {} : { assignedToId: user.id }) as Prisma.TaskWhereInput),
    };
    const pendingTasks = await this.prisma.task.count({
      where: { ...taskWhereBase, status: TaskStatus.PENDING },
    });

    return {
      totalLeads,
      qualifiedLeads,
      convertedLeads,
      conversionRate,
      leadsByStatus: leadStatusGroups
        .map(({ status, _count }) => ({ status, count: _count._all }))
        .sort((a, b) => b.count - a.count),
      leadsBySource: leadSourceGroups
        .map(({ source, _count }) => ({ source, count: _count._all }))
        .sort((a, b) => b.count - a.count),
      activeDeals,
      pipelineValue: pipelineAgg._sum.amount?.toNumber() ?? 0,
      wonRevenue: wonAgg._sum.amount?.toNumber() ?? 0,
      pendingTasks,
    };
  }

  async pipeline(user: AuthUser) {
    // Get default pipeline
    const pipeline = await this.prisma.pipeline.findFirst({
      where: { isDefault: true },
      include: {
        stages: { orderBy: { position: 'asc' } },
      },
    });
    if (!pipeline) {
      return { pipeline: null, stages: [] };
    }

    const dealWhereBase: Prisma.DealWhereInput = {
      archivedAt: null,
      status: DealStatus.OPEN,
      pipelineId: pipeline.id,
      ...((this.isPrivileged(user) ? {} : { ownerId: user.id }) as Prisma.DealWhereInput),
    };

    const stagesData = await Promise.all(
      pipeline.stages.map(async (stage) => {
        const [count, agg] = await Promise.all([
          this.prisma.deal.count({ where: { ...dealWhereBase, stageId: stage.id } }),
          this.prisma.deal.aggregate({
            where: { ...dealWhereBase, stageId: stage.id },
            _sum: { amount: true },
          }),
        ]);
        return {
          stageId: stage.id,
          name: stage.name,
          position: stage.position,
          isWon: stage.isWon,
          isLost: stage.isLost,
          count,
          value: agg._sum.amount?.toNumber() ?? 0,
        };
      }),
    );

    return {
      pipeline: { id: pipeline.id, name: pipeline.name },
      stages: stagesData,
    };
  }

  async tasks(user: AuthUser) {
    const taskWhereBase: Prisma.TaskWhereInput = {
      archivedAt: null,
      ...((this.isPrivileged(user) ? {} : { assignedToId: user.id }) as Prisma.TaskWhereInput),
    };
    const [pending, completed, cancelled, overdue] = await Promise.all([
      this.prisma.task.count({ where: { ...taskWhereBase, status: TaskStatus.PENDING } }),
      this.prisma.task.count({ where: { ...taskWhereBase, status: TaskStatus.COMPLETED } }),
      this.prisma.task.count({ where: { ...taskWhereBase, status: TaskStatus.CANCELLED } }),
      this.prisma.task.count({
        where: {
          ...taskWhereBase,
          status: TaskStatus.PENDING,
          dueAt: { lt: new Date() },
        },
      }),
    ]);
    return { pending, completed, cancelled, overdue };
  }
}
