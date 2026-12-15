import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ContactsService } from './contacts.service';
import { AuthUser } from '../common/interfaces/auth-user';

const admin: AuthUser = { id: 'u1', email: 'admin@nexora.local', role: 'ADMIN' };
const rep: AuthUser = { id: 'u1', email: 'rep@nexora.local', role: 'SALES_REP' };

function mockPrisma() {
  return {
    user: { findUnique: jest.fn() },
    company: { findFirst: jest.fn() },
    contact: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
  };
}

function makeService(prisma: ReturnType<typeof mockPrisma>) {
  return new ContactsService(prisma as unknown as PrismaService);
}

describe('ContactsService', () => {
  let prisma: ReturnType<typeof mockPrisma>;
  let service: ContactsService;

  beforeEach(() => {
    prisma = mockPrisma();
    service = makeService(prisma);
  });

  it('creates a contact linked to the current user', async () => {
    prisma.contact.findFirst.mockResolvedValue(null);
    prisma.user.findUnique.mockResolvedValue({ id: 'u1', isActive: true });
    prisma.contact.create.mockImplementation(({ data }: { data: unknown }) => data);

    const result = await service.create(admin, { firstName: 'Jane', lastName: 'Doe', email: 'jane@example.com' });
    expect(prisma.contact.create).toHaveBeenCalled();
    expect(result).toMatchObject({ firstName: 'Jane', lastName: 'Doe', email: 'jane@example.com', ownerId: 'u1' });
  });

  it('rejects duplicate contact emails', async () => {
    prisma.contact.findFirst.mockResolvedValue({ id: 'c1' });
    await expect(
      service.create(admin, { firstName: 'Jane', lastName: 'Doe', email: 'jane@example.com' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('forbids a sales rep from assigning a contact to another user', async () => {
    await expect(
      service.create(rep, { firstName: 'Jane', lastName: 'Doe', ownerId: 'u2' } as never),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('resolves the contact company when provided', async () => {
    prisma.contact.findFirst.mockResolvedValue(null);
    prisma.user.findUnique.mockResolvedValue({ id: 'u1', isActive: true });
    prisma.company.findFirst.mockResolvedValue({ id: 'co1' });
    prisma.contact.create.mockImplementation(({ data }: { data: unknown }) => data);

    const result = await service.create(admin, {
      firstName: 'Jane',
      lastName: 'Doe',
      companyId: 'co1',
    });
    expect(result).toMatchObject({ companyId: 'co1' });
  });

  it('scopes contact list to owned records for a sales rep', async () => {
    prisma.contact.findFirst.mockResolvedValue(null);
    prisma.contact.findMany.mockResolvedValue([]);
    prisma.contact.count.mockResolvedValue(0);

    const result = await service.findAll(rep, {} as never);
    expect(prisma.contact.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ ownerId: 'u1', archivedAt: null }),
      }),
    );
    expect(result.meta.total).toBe(0);
  });

  it('returns not found for an inaccessible contact of a sales rep', async () => {
    prisma.contact.findFirst.mockResolvedValue(null);
    await expect(service.findOne(rep, '00000000-0000-0000-0000-000000000001')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
