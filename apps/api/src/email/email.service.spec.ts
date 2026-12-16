import { ForbiddenException } from '@nestjs/common';
import { AuthUser } from '../common/interfaces/auth-user';
import { PrismaService } from '../prisma/prisma.service';
import { EmailService } from './email.service';
import { SendEmailDto } from './dto/email.dto';

const user: AuthUser = {
  id: '22222222-2222-4222-8222-222222222222',
  email: 'admin@nexora.local',
  role: 'ADMIN',
};

const dto: SendEmailDto = {
  recipientType: 'LEAD',
  recipientId: '33333333-3333-4333-8333-333333333333',
  subject: 'Following up',
  body: 'Hi {{first_name}},\n\nFollowing up about {{company}}.\n\n{{unsubscribe_link}}',
  confirm: true,
};

function setup(consent = true) {
  const prisma = {
    lead: {
      findFirst: jest.fn().mockResolvedValue({
        id: dto.recipientId,
        name: 'Avery Morgan',
        email: 'avery@example.com',
        companyName: 'Northstar Analytics',
        source: 'WEBSITE',
        status: 'NEW',
        marketingConsent: consent,
        unsubscribedAt: null,
        company: null,
      }),
      updateMany: jest.fn(),
    },
    contact: { findFirst: jest.fn(), updateMany: jest.fn() },
    emailSuppression: { findUnique: jest.fn().mockResolvedValue(null) },
    emailMessage: {
      findUnique: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockImplementation(({ data }) => Promise.resolve({ id: 'message-1', ...data })),
    },
    auditLog: { create: jest.fn().mockResolvedValue({}) },
  };
  const provider = {
    isConfigured: jest.fn().mockReturnValue(true),
    fromAddress: jest.fn().mockReturnValue('Nexora CRM <no-reply@example.com>'),
  };
  const queue = { enqueue: jest.fn() };
  const config = {
    get: jest.fn().mockImplementation((key: string) =>
      key === 'APP_URL' ? 'https://crm.example.com' : undefined,
    ),
  };
  const service = new EmailService(
    prisma as unknown as PrismaService,
    config as never,
    provider as never,
    {} as never,
    queue as never,
    {} as never,
  );
  return { service, prisma, provider, queue };
}

describe('EmailService consent and duplicate safeguards', () => {
  it('blocks individual sends without marketing consent', async () => {
    const { service, prisma, provider, queue } = setup(false);
    await expect(service.sendOne(user, dto)).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.emailMessage.create).not.toHaveBeenCalled();
    expect(provider.isConfigured).toHaveBeenCalled();
    expect(queue.enqueue).not.toHaveBeenCalled();
  });

  it('prevents a duplicate send of the same email on the same day', async () => {
    const { service, prisma, queue } = setup();
    const first = await service.sendOne(user, dto);
    expect(first.duplicate).toBe(false);
    expect(prisma.emailMessage.create).toHaveBeenCalledTimes(1);
    const dedupeKey = prisma.emailMessage.create.mock.calls[0][0].data.dedupeKey as string;

    prisma.emailMessage.findUnique.mockResolvedValue({
      id: 'message-1',
      dedupeKey,
      status: 'SENT',
    });
    const second = await service.sendOne(user, dto);
    expect(second.duplicate).toBe(true);
    expect(prisma.emailMessage.create).toHaveBeenCalledTimes(1);
    expect(queue.enqueue).toHaveBeenCalledTimes(1);
  });

  it('appends a working unsubscribe link to every outbound body', async () => {
    const { service, prisma } = setup();
    dto.body = 'Hi {{first_name}},\n\nFollowing up about {{company}}.';
    await service.sendOne(user, dto);
    const body = prisma.emailMessage.create.mock.calls[0][0].data.body as string;
    expect(body).toContain('https://crm.example.com/unsubscribe?token=');
  });
});
