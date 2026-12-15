import { AuthUser } from '../common/interfaces/auth-user';
import { PrismaService } from '../prisma/prisma.service';
import { DashboardService } from './dashboard.service';

const rep: AuthUser = { id: 'rep-1', email: 'rep@nexora.local', role: 'SALES_REP' };

function mockPrisma() {
  return {
    lead: {
      count: jest.fn(),
      groupBy: jest.fn(),
    },
    deal: {
      count: jest.fn(),
      aggregate: jest.fn(),
    },
    task: {
      count: jest.fn(),
    },
  };
}

describe('DashboardService', () => {
  it('returns lead status/source chart data scoped to the current representative', async () => {
    const prisma = mockPrisma();
    prisma.lead.count
      .mockResolvedValueOnce(5)
      .mockResolvedValueOnce(2)
      .mockResolvedValueOnce(1);
    prisma.lead.groupBy
      .mockResolvedValueOnce([
        { status: 'NEW', _count: { _all: 3 } },
        { status: 'QUALIFIED', _count: { _all: 2 } },
      ])
      .mockResolvedValueOnce([
        { source: 'WEBSITE', _count: { _all: 3 } },
        { source: 'REFERRAL', _count: { _all: 2 } },
      ]);
    prisma.deal.count.mockResolvedValue(2);
    prisma.deal.aggregate
      .mockResolvedValueOnce({ _sum: { amount: { toNumber: () => 18000 } } })
      .mockResolvedValueOnce({ _sum: { amount: { toNumber: () => 7000 } } });
    prisma.task.count.mockResolvedValue(3);

    const service = new DashboardService(prisma as unknown as PrismaService);
    const summary = await service.summary(rep, { from: '2026-01-01', to: '2026-01-31' } as never);

    expect(summary.leadsByStatus).toEqual([
      { status: 'NEW', count: 3 },
      { status: 'QUALIFIED', count: 2 },
    ]);
    expect(summary.leadsBySource).toEqual([
      { source: 'WEBSITE', count: 3 },
      { source: 'REFERRAL', count: 2 },
    ]);
    expect(prisma.lead.groupBy).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        by: ['status'],
        where: expect.objectContaining({
          assignedToId: rep.id,
          archivedAt: null,
          createdAt: { gte: new Date('2026-01-01'), lte: new Date('2026-01-31') },
        }),
      }),
    );
    expect(prisma.lead.groupBy).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ by: ['source'], where: expect.objectContaining({ assignedToId: rep.id }) }),
    );
  });
});
