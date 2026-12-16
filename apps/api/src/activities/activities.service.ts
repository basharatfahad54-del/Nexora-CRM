import {
  BadRequestException,
  NotFoundException,
  Injectable,
} from '@nestjs/common';
import { ActivityType, Prisma } from '@prisma/client';
import { AuthUser } from '../common/interfaces/auth-user';
import { paginated } from '../common/scope';
import { PrismaService } from '../prisma/prisma.service';
import { ActivityQueryDto } from './dto/activity-query.dto';
import { CreateActivityDto } from './dto/create-activity.dto';
import { UpdateActivityDto } from './dto/update-activity.dto';

const ACTIVITY_INCLUDE = {
  lead: { select: { id: true, name: true, status: true } },
  contact: { select: { id: true, firstName: true, lastName: true } },
  company: { select: { id: true, name: true } },
  deal: { select: { id: true, title: true, status: true } },
  actor: { select: { id: true, name: true, email: true } },
} satisfies Prisma.ActivityInclude;

@Injectable()
export class ActivitiesService {
  constructor(private readonly prisma: PrismaService) {}

  private findScoped(user: AuthUser, id: string) {
    return this.prisma.activity.findFirst({
      where: {
        id,
        ...(user.role === 'SALES_REP' ? { actorId: user.id } : {}),
      },
      include: ACTIVITY_INCLUDE,
    });
  }

  async findAll(user: AuthUser, query: ActivityQueryDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const type = query.type ? (query.type as ActivityType) : undefined;
    const search = query.search?.trim();
    const where: Prisma.ActivityWhereInput = {
      ...(user.role === 'SALES_REP' ? { actorId: user.id } : {}),
      ...(type ? { type } : {}),
      ...(search
        ? {
            OR: [
              { subject: { contains: search, mode: 'insensitive' } },
              { body: { contains: search, mode: 'insensitive' } },
              { lead: { name: { contains: search, mode: 'insensitive' } } },
              { contact: { firstName: { contains: search, mode: 'insensitive' } } },
              { company: { name: { contains: search, mode: 'insensitive' } } },
              { deal: { title: { contains: search, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };
    const orderBy = {
      [query.sortBy ?? 'occurredAt']: query.sortOrder ?? 'desc',
    } as Prisma.ActivityOrderByWithRelationInput;

    const [items, total] = await Promise.all([
      this.prisma.activity.findMany({
        where,
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: ACTIVITY_INCLUDE,
      }),
      this.prisma.activity.count({ where }),
    ]);

    return paginated(items, total, page, pageSize);
  }

  async findOne(user: AuthUser, id: string) {
    const activity = await this.findScoped(user, id);
    if (!activity) throw new NotFoundException('Activity not found');
    return activity;
  }

  async create(user: AuthUser, dto: CreateActivityDto) {
    const subject = dto.subject?.trim();
    if (!subject && !dto.body) {
      throw new BadRequestException('Activity subject or body is required');
    }

    const data: Prisma.ActivityCreateInput = {
      type: dto.type,
      subject: subject,
      body: dto.body,
      actor: { connect: { id: user.id } },
    };

    if (dto.leadId !== undefined) {
      data.lead = { connect: { id: dto.leadId } };
    }
    if (dto.contactId !== undefined) {
      data.contact = { connect: { id: dto.contactId } };
    }
    if (dto.companyId !== undefined) {
      data.company = { connect: { id: dto.companyId } };
    }
    if (dto.dealId !== undefined) {
      data.deal = { connect: { id: dto.dealId } };
    }

    return this.prisma.activity.create({
      data,
      include: ACTIVITY_INCLUDE,
    });
  }

  async update(user: AuthUser, id: string, dto: UpdateActivityDto) {
    await this.findScoped(user, id);

    const data: Prisma.ActivityUpdateInput = {
      subject: dto.subject?.trim(),
      body: dto.body,
      type: dto.type as ActivityType,
    };

    if (dto.leadId !== undefined) {
      data.lead = dto.leadId ? { connect: { id: dto.leadId } } : {};
    }
    if (dto.contactId !== undefined) {
      data.contact = dto.contactId ? { connect: { id: dto.contactId } } : {};
    }
    if (dto.companyId !== undefined) {
      data.company = dto.companyId ? { connect: { id: dto.companyId } } : {};
    }
    if (dto.dealId !== undefined) {
      data.deal = dto.dealId ? { connect: { id: dto.dealId } } : {};
    }

    return this.prisma.activity.update({
      where: { id },
      data,
      include: ACTIVITY_INCLUDE,
    });
  }

  async archive(user: AuthUser, id: string) {
    await this.findScoped(user, id);
    return this.prisma.activity.update({
      where: { id },
      data: {},
    });
  }

  async restore(user: AuthUser, id: string) {
    await this.findScoped(user, id);
    return this.prisma.activity.update({
      where: { id },
      data: {},
    });
  }
}