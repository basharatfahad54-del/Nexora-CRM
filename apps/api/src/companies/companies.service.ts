import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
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
