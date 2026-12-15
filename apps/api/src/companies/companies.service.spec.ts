import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CompaniesService } from './companies.service';
import { AuthUser } from '../common/interfaces/auth-user';

const admin: AuthUser = { id: 'u1', email: 'admin@nexora.local', role: 'ADMIN' };
const rep: AuthUser = { id: 'u1', email: 'rep@nexora.local', role: 'SALES_REP' };

function mockPrisma() {
  return {
    user: { findUnique: jest.fn() },
    company: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
  };
}

function makeService(prisma: ReturnType<typeof mockPrisma>) {
  return new CompaniesService(prisma as unknown as PrismaService);
}

describe('CompaniesService', () => {
  let prisma: ReturnType<typeof mockPrisma>;
  let service: CompaniesService;

  beforeEach(() => {
    prisma = mockPrisma();
    service = makeService(prisma);
  });

  it('creates a company with the current user as owner for an admin', async () => {
    prisma.company.findFirst.mockResolvedValue(null);
    prisma.user.findUnique.mockResolvedValue({ id: 'u1', isActive: true });
    prisma.company.create.mockImplementation(({ data }: { data: unknown }) => data);

    const result = await service.create(admin, { name: 'Acme Inc' });
    expect(prisma.company.create).toHaveBeenCalled();
    expect(result).toMatchObject({ name: 'Acme Inc', ownerId: 'u1' });
  });

  it('rejects duplicate company names', async () => {
    prisma.company.findFirst.mockResolvedValue({ id: 'c1' });
    await expect(service.create(admin, { name: 'Acme Inc' })).rejects.toBeInstanceOf(ConflictException);
  });

  it('forbids a sales rep from assigning a company to another user', async () => {
    await expect(
      service.create(rep, { name: 'Acme Inc', ownerId: 'u2' } as never),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('scopes company list to owned records for a sales rep', async () => {
    prisma.company.findFirst.mockResolvedValue(null);
    prisma.company.findMany.mockResolvedValue([]);
    prisma.company.count.mockResolvedValue(0);

    const result = await service.findAll(rep, {} as never);
    expect(prisma.company.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ ownerId: 'u1', archivedAt: null }),
      }),
    );
    expect(result.data).toEqual([]);
    expect(result.meta.total).toBe(0);
  });

  it('returns not found for an inaccessible company of a sales rep', async () => {
    prisma.company.findFirst.mockResolvedValue(null);
    await expect(service.findOne(rep, '00000000-0000-0000-0000-000000000001')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('rejects an invalid sortBy field', async () => {
    await expect(service.findAll(admin, { sortBy: 'hax' } as never)).rejects.toThrow('Invalid sortBy');
  });
});
