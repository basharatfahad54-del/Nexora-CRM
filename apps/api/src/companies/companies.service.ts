import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { AuthUser } from '../common/interfaces/auth-user';
import { ownershipWhere, paginated } from '../common/scope';
import { PrismaService } from '../prisma/prisma.service';
import { CompanyQueryDto } from './dto/company-query.dto';
import { CreateCompanyDto } from './dto/create-company.dto';
import { UpdateCompanyDto } from './dto/update-company.dto';

const COMPANY_INCLUDE = {
  owner: { select: { id: true, name: true, email: true } },
  _count: { select: { contacts: true, leads: true, deals: true } },
} satisfies Prisma.CompanyInclude;

const CUSTOMER_360_COMPANY_SELECT = {
  id: true,
  name: true,
  website: true,
  industry: true,
  phone: true,
  address: true,
  notes: true,
  createdAt: true,
  updatedAt: true,
  archivedAt: true,
  owner: { select: { id: true, name: true, email: true } },
} satisfies Prisma.CompanySelect;

const CUSTOMER_360_CONTACT_SELECT = {
  id: true,
  firstName: true,
  lastName: true,
  email: true,
  phone: true,
  jobTitle: true,
  createdAt: true,
  owner: { select: { id: true, name: true } },
} satisfies Prisma.ContactSelect;

const CUSTOMER_360_LEAD_SELECT = {
  id: true,
  name: true,
  email: true,
  status: true,
  priority: true,
  createdAt: true,
  assignedTo: { select: { id: true, name: true } },
} satisfies Prisma.LeadSelect;

const CUSTOMER_360_DEAL_SELECT = {
  id: true,
  title: true,
  amount: true,
  currencyCode: true,
  status: true,
  expectedCloseDate: true,
  createdAt: true,
  stage: { select: { id: true, name: true, position: true } },
  owner: { select: { id: true, name: true } },
} satisfies Prisma.DealSelect;

const CUSTOMER_360_TASK_SELECT = {
  id: true,
  title: true,
  description: true,
  dueAt: true,
  status: true,
  createdAt: true,
  assignedTo: { select: { id: true, name: true } },
} satisfies Prisma.TaskSelect;

const CUSTOMER_360_ACTIVITY_SELECT = {
  id: true,
  type: true,
  subject: true,
  body: true,
  occurredAt: true,
  actor: { select: { id: true, name: true } },
} satisfies Prisma.ActivitySelect;

@Injectable()
export class CompaniesService {
  constructor(private readonly prisma: PrismaService) {}

  private isPrivileged(user: AuthUser): boolean {
    return user.role === 'ADMIN' || user.role === 'SALES_MANAGER';
  }

  private scope(user: AuthUser): Prisma.CompanyWhereInput {
    return ownershipWhere(user, 'ownerId') as Prisma.CompanyWhereInput;
  }

  private async resolveOwnerId(user: AuthUser, requestedOwnerId?: string): Promise<string> {
    if (!this.isPrivileged(user) && requestedOwnerId && requestedOwnerId !== user.id) {
      throw new ForbiddenException('Sales representatives cannot assign a company to another user');
    }

    const ownerId = requestedOwnerId ?? user.id;
    const owner = await this.prisma.user.findUnique({
      where: { id: ownerId },
      select: { id: true, isActive: true },
    });
    if (!owner || !owner.isActive) {
      throw new BadRequestException('Company owner must be an active user');
    }
    return ownerId;
  }

  private async assertUniqueName(name: string, excludeId?: string): Promise<void> {
    const duplicate = await this.prisma.company.findFirst({
      where: {
        name: { equals: name.trim(), mode: 'insensitive' },
        archivedAt: null,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { id: true },
    });
    if (duplicate) {
      throw new ConflictException('A company with this name already exists');
    }
  }

  private findScoped(user: AuthUser, id: string) {
    return this.prisma.company.findFirst({
      where: { id, ...this.scope(user) },
      include: COMPANY_INCLUDE,
    });
  }

  async findAll(user: AuthUser, query: CompanyQueryDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const search = query.search?.trim();
    const where: Prisma.CompanyWhereInput = {
      ...this.scope(user),
      ...(query.archived ? { archivedAt: { not: null } } : { archivedAt: null }),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { industry: { contains: search, mode: 'insensitive' } },
              { website: { contains: search, mode: 'insensitive' } },
              { phone: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const orderBy = {
      [query.sortBy ?? 'createdAt']: query.sortOrder ?? 'desc',
    } as Prisma.CompanyOrderByWithRelationInput;
    const allowedSortBy = ['name', 'industry', 'createdAt', 'updatedAt'];
    if (query.sortBy && !allowedSortBy.includes(query.sortBy)) {
      throw new BadRequestException('Invalid sortBy');
    }

    const [items, total] = await Promise.all([
      this.prisma.company.findMany({
        where,
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: COMPANY_INCLUDE,
      }),
      this.prisma.company.count({ where }),
    ]);

    return paginated(items, total, page, pageSize);
  }

  async findOne(user: AuthUser, id: string) {
    const company = await this.findScoped(user, id);
    if (!company) throw new NotFoundException('Company not found');
    return company;
  }

  async customer360(user: AuthUser, id: string, query: PaginationQueryDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const skip = (page - 1) * pageSize;
    const isSalesRep = user.role === 'SALES_REP';

    const company = await this.prisma.company.findFirst({
      where: { id, ...this.scope(user) },
      select: CUSTOMER_360_COMPANY_SELECT,
    });
    if (!company) throw new NotFoundException('Company not found');

    const contactWhere: Prisma.ContactWhereInput = {
      companyId: id,
      archivedAt: null,
      ...(isSalesRep ? { ownerId: user.id } : {}),
    };
    const leadWhere: Prisma.LeadWhereInput = {
      companyId: id,
      archivedAt: null,
      ...(isSalesRep ? { assignedToId: user.id } : {}),
    };
    const dealWhere: Prisma.DealWhereInput = {
      companyId: id,
      archivedAt: null,
      ...(isSalesRep ? { ownerId: user.id } : {}),
    };
    const taskWhere: Prisma.TaskWhereInput = {
      archivedAt: null,
      ...(isSalesRep ? { assignedToId: user.id } : {}),
      OR: [
        { companyId: id },
        {
          contact: {
            is: {
              companyId: id,
              archivedAt: null,
              ...(isSalesRep ? { ownerId: user.id } : {}),
            },
          },
        },
        {
          lead: {
            is: {
              companyId: id,
              archivedAt: null,
              ...(isSalesRep ? { assignedToId: user.id } : {}),
            },
          },
        },
        {
          deal: {
            is: {
              companyId: id,
              archivedAt: null,
              ...(isSalesRep ? { ownerId: user.id } : {}),
            },
          },
        },
      ],
    };
    const activityWhere: Prisma.ActivityWhereInput = {
      OR: [
        { companyId: id },
        {
          contact: {
            is: {
              companyId: id,
              archivedAt: null,
              ...(isSalesRep ? { ownerId: user.id } : {}),
            },
          },
        },
        {
          lead: {
            is: {
              companyId: id,
              archivedAt: null,
              ...(isSalesRep ? { assignedToId: user.id } : {}),
            },
          },
        },
        {
          deal: {
            is: {
              companyId: id,
              archivedAt: null,
              ...(isSalesRep ? { ownerId: user.id } : {}),
            },
          },
        },
      ],
    };

    const [contacts, contactTotal, leads, leadTotal, deals, dealTotal, tasks, taskTotal, activities, activityTotal] =
      await Promise.all([
        this.prisma.contact.findMany({
          where: contactWhere,
          orderBy: { createdAt: 'desc' },
          skip,
          take: pageSize,
          select: CUSTOMER_360_CONTACT_SELECT,
        }),
        this.prisma.contact.count({ where: contactWhere }),
        this.prisma.lead.findMany({
          where: leadWhere,
          orderBy: { createdAt: 'desc' },
          skip,
          take: pageSize,
          select: CUSTOMER_360_LEAD_SELECT,
        }),
        this.prisma.lead.count({ where: leadWhere }),
        this.prisma.deal.findMany({
          where: dealWhere,
          orderBy: { createdAt: 'desc' },
          skip,
          take: pageSize,
          select: CUSTOMER_360_DEAL_SELECT,
        }),
        this.prisma.deal.count({ where: dealWhere }),
        this.prisma.task.findMany({
          where: taskWhere,
          orderBy: { createdAt: 'desc' },
          skip,
          take: pageSize,
          select: CUSTOMER_360_TASK_SELECT,
        }),
        this.prisma.task.count({ where: taskWhere }),
        this.prisma.activity.findMany({
          where: activityWhere,
          orderBy: { occurredAt: 'desc' },
          skip,
          take: pageSize,
          select: CUSTOMER_360_ACTIVITY_SELECT,
        }),
        this.prisma.activity.count({ where: activityWhere }),
      ]);

    return {
      company,
      contacts: paginated(contacts, contactTotal, page, pageSize),
      leads: paginated(leads, leadTotal, page, pageSize),
      deals: paginated(deals, dealTotal, page, pageSize),
      tasks: paginated(tasks, taskTotal, page, pageSize),
      activities: paginated(activities, activityTotal, page, pageSize),
    };
  }

  async create(user: AuthUser, dto: CreateCompanyDto) {
    const name = dto.name.trim();
    await this.assertUniqueName(name);
    const ownerId = await this.resolveOwnerId(user, dto.ownerId);

    return this.prisma.company.create({
      data: {
        name,
        website: dto.website,
        industry: dto.industry,
        phone: dto.phone,
        address: dto.address,
        notes: dto.notes,
        ownerId,
      },
      include: COMPANY_INCLUDE,
    });
  }

  async update(user: AuthUser, id: string, dto: UpdateCompanyDto) {
    await this.findOne(user, id);
    if (dto.name !== undefined) await this.assertUniqueName(dto.name, id);

    const data: Prisma.CompanyUpdateInput = {};
    if (dto.name !== undefined) data.name = dto.name.trim();
    if (dto.website !== undefined) data.website = dto.website;
    if (dto.industry !== undefined) data.industry = dto.industry;
    if (dto.phone !== undefined) data.phone = dto.phone;
    if (dto.address !== undefined) data.address = dto.address;
    if (dto.notes !== undefined) data.notes = dto.notes;
    if (dto.ownerId !== undefined) {
      const ownerId = await this.resolveOwnerId(user, dto.ownerId);
      data.owner = { connect: { id: ownerId } };
    }

    return this.prisma.company.update({
      where: { id },
      data,
      include: COMPANY_INCLUDE,
    });
  }

  async archive(user: AuthUser, id: string) {
    await this.findOne(user, id);
    return this.prisma.company.update({
      where: { id },
      data: { archivedAt: new Date() },
      include: COMPANY_INCLUDE,
    });
  }

  async restore(user: AuthUser, id: string) {
    await this.findOne(user, id);
    return this.prisma.company.update({
      where: { id },
      data: { archivedAt: null },
      include: COMPANY_INCLUDE,
    });
  }
}
