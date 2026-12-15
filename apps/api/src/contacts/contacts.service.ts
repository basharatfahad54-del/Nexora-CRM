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
import { ContactQueryDto } from './dto/contact-query.dto';
import { CreateContactDto } from './dto/create-contact.dto';
import { UpdateContactDto } from './dto/update-contact.dto';

const CONTACT_INCLUDE = {
  company: { select: { id: true, name: true } },
  owner: { select: { id: true, name: true, email: true } },
} satisfies Prisma.ContactInclude;

@Injectable()
export class ContactsService {
  constructor(private readonly prisma: PrismaService) {}

  private isPrivileged(user: AuthUser): boolean {
    return user.role === 'ADMIN' || user.role === 'SALES_MANAGER';
  }

  private scope(user: AuthUser): Prisma.ContactWhereInput {
    return ownershipWhere(user, 'ownerId') as Prisma.ContactWhereInput;
  }

  private async resolveOwnerId(user: AuthUser, requestedOwnerId?: string): Promise<string> {
    if (!this.isPrivileged(user) && requestedOwnerId && requestedOwnerId !== user.id) {
      throw new ForbiddenException('Sales representatives cannot assign a contact to another user');
    }

    const ownerId = requestedOwnerId ?? user.id;
    const owner = await this.prisma.user.findUnique({
      where: { id: ownerId },
      select: { id: true, isActive: true },
    });
    if (!owner || !owner.isActive) {
      throw new BadRequestException('Contact owner must be an active user');
    }
    return ownerId;
  }

  private async resolveCompanyId(user: AuthUser, companyId?: string): Promise<string | undefined> {
    if (!companyId) return undefined;
    const company = await this.prisma.company.findFirst({
      where: {
        id: companyId,
        archivedAt: null,
        ...(ownershipWhere(user, 'ownerId') as Prisma.CompanyWhereInput),
      },
      select: { id: true },
    });
    if (!company) {
      throw new BadRequestException('Company not found or not accessible');
    }
    return companyId;
  }

  private async assertUniqueEmail(email: string | undefined, excludeId?: string): Promise<void> {
    if (!email) return;
    const duplicate = await this.prisma.contact.findFirst({
      where: {
        email: { equals: email.trim().toLowerCase(), mode: 'insensitive' },
        archivedAt: null,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { id: true },
    });
    if (duplicate) {
      throw new ConflictException('A contact with this email already exists');
    }
  }

  private findScoped(user: AuthUser, id: string) {
    return this.prisma.contact.findFirst({
      where: { id, ...this.scope(user) },
      include: CONTACT_INCLUDE,
    });
  }

  async findAll(user: AuthUser, query: ContactQueryDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const search = query.search?.trim();
    const where: Prisma.ContactWhereInput = {
      ...this.scope(user),
      ...(query.archived ? { archivedAt: { not: null } } : { archivedAt: null }),
      ...(query.companyId ? { companyId: query.companyId } : {}),
      ...(search
        ? {
            OR: [
              { firstName: { contains: search, mode: 'insensitive' } },
              { lastName: { contains: search, mode: 'insensitive' } },
              { email: { contains: search, mode: 'insensitive' } },
              { phone: { contains: search, mode: 'insensitive' } },
              { jobTitle: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const orderBy = {
      [query.sortBy ?? 'createdAt']: query.sortOrder ?? 'desc',
    } as Prisma.ContactOrderByWithRelationInput;
    const allowedSortBy = ['firstName', 'lastName', 'email', 'createdAt', 'updatedAt'];
    if (query.sortBy && !allowedSortBy.includes(query.sortBy)) {
      throw new BadRequestException('Invalid sortBy');
    }

    const [items, total] = await Promise.all([
      this.prisma.contact.findMany({
        where,
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: CONTACT_INCLUDE,
      }),
      this.prisma.contact.count({ where }),
    ]);

    return paginated(items, total, page, pageSize);
  }

  async findOne(user: AuthUser, id: string) {
    const contact = await this.findScoped(user, id);
    if (!contact) throw new NotFoundException('Contact not found');
    return contact;
  }

  async create(user: AuthUser, dto: CreateContactDto) {
    const email = dto.email?.trim().toLowerCase();
    await this.assertUniqueEmail(email);
    const ownerId = await this.resolveOwnerId(user, dto.ownerId);
    const companyId = await this.resolveCompanyId(user, dto.companyId);

    return this.prisma.contact.create({
      data: {
        firstName: dto.firstName.trim(),
        lastName: dto.lastName.trim(),
        email,
        phone: dto.phone,
        jobTitle: dto.jobTitle,
        notes: dto.notes,
        ownerId,
        companyId,
      },
      include: CONTACT_INCLUDE,
    });
  }

  async update(user: AuthUser, id: string, dto: UpdateContactDto) {
    await this.findOne(user, id);
    if (dto.email !== undefined) {
      await this.assertUniqueEmail(dto.email.trim().toLowerCase(), id);
    }

    const data: Prisma.ContactUpdateInput = {};
    if (dto.firstName !== undefined) data.firstName = dto.firstName.trim();
    if (dto.lastName !== undefined) data.lastName = dto.lastName.trim();
    if (dto.email !== undefined) data.email = dto.email.trim().toLowerCase();
    if (dto.phone !== undefined) data.phone = dto.phone;
    if (dto.jobTitle !== undefined) data.jobTitle = dto.jobTitle;
    if (dto.notes !== undefined) data.notes = dto.notes;
    if (dto.ownerId !== undefined) {
      const ownerId = await this.resolveOwnerId(user, dto.ownerId);
      data.owner = { connect: { id: ownerId } };
    }
    if (dto.companyId !== undefined) {
      const companyId = await this.resolveCompanyId(user, dto.companyId);
      if (companyId) data.company = { connect: { id: companyId } };
      else data.company = { disconnect: true };
    }

    return this.prisma.contact.update({
      where: { id },
      data,
      include: CONTACT_INCLUDE,
    });
  }

  async archive(user: AuthUser, id: string) {
    await this.findOne(user, id);
    return this.prisma.contact.update({
      where: { id },
      data: { archivedAt: new Date() },
      include: CONTACT_INCLUDE,
    });
  }

  async restore(user: AuthUser, id: string) {
    await this.findOne(user, id);
    return this.prisma.contact.update({
      where: { id },
      data: { archivedAt: null },
      include: CONTACT_INCLUDE,
    });
  }
}
