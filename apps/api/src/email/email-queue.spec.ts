import { EmailQueueService } from './email-queue.service';
import { PrismaService } from '../prisma/prisma.service';

const message = {
  id: '44444444-4444-4444-8444-444444444444',
  campaignId: null,
  recipientId: null,
  leadId: '55555555-5555-4555-8555-555555555555',
  contactId: null,
  toEmail: 'avery@example.com',
  subject: 'Following up',
  body: 'Hello',
  dedupeKey: 'dedupe-1',
  status: 'QUEUED',
};

function setup(consent: boolean, suppressed = false) {
  const prisma = {
    emailMessage: {
      findUnique: jest.fn().mockResolvedValue(message),
      update: jest.fn().mockResolvedValue({}),
    },
    emailSuppression: {
      findUnique: jest.fn().mockResolvedValue(
        suppressed ? { email: message.toEmail, reason: 'UNSUBSCRIBED' } : null,
      ),
      upsert: jest.fn(),
    },
    lead: {
      findUnique: jest.fn().mockResolvedValue({
        marketingConsent: consent,
        unsubscribedAt: null,
      }),
    },
    contact: { findUnique: jest.fn() },
    emailCampaign: { findUnique: jest.fn() },
    emailCampaignRecipient: { updateMany: jest.fn() },
    auditLog: { create: jest.fn() },
  };
  const provider = { send: jest.fn().mockResolvedValue({ providerId: 'provider-1' }) };
  const config = { get: jest.fn().mockReturnValue(20) };
  return {
    service: new EmailQueueService(prisma as unknown as PrismaService, provider as never, config as never),
    prisma,
    provider,
  };
}

describe('EmailQueueService safeguards', () => {
  it('does not send when consent was revoked after approval', async () => {
    const { service, provider, prisma } = setup(false);
    const result = await service.processMessage(message.id);
    expect(result).toBe('skipped');
    expect(provider.send).not.toHaveBeenCalled();
    expect(prisma.emailMessage.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: 'FAILED',
          error: expect.stringContaining('consent'),
        }),
      }),
    );
  });

  it('does not send to suppressed addresses', async () => {
    const { service, provider } = setup(true, true);
    const result = await service.processMessage(message.id);
    expect(result).toBe('skipped');
    expect(provider.send).not.toHaveBeenCalled();
  });

  it('sends eligible queued messages and records the provider id', async () => {
    const { service, provider, prisma } = setup(true);
    const result = await service.processMessage(message.id);
    expect(result).toBe('sent');
    expect(provider.send).toHaveBeenCalledWith(
      expect.objectContaining({ to: message.toEmail, dedupeKey: message.dedupeKey }),
    );
    expect(prisma.emailMessage.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: 'SENT', providerId: 'provider-1' }),
      }),
    );
  });
});
