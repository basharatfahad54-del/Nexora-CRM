import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  CampaignRecipientStatus,
  CampaignStatus,
  EmailMessageStatus,
  SuppressionReason,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { EmailProviderService } from './email-provider.service';

@Injectable()
export class EmailQueueService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(EmailQueueService.name);
  private readonly queue: string[] = [];
  private drainTimer: NodeJS.Timeout | null = null;
  private interval: NodeJS.Timeout | null = null;
  private draining = false;
  private sentTimestamps: number[] = [];

  constructor(
    private readonly prisma: PrismaService,
    private readonly provider: EmailProviderService,
    private readonly config: ConfigService,
  ) {}

  onModuleInit() {
    this.interval = setInterval(() => void this.drain(), 1000);
  }

  onModuleDestroy() {
    if (this.interval) clearInterval(this.interval);
    if (this.drainTimer) clearTimeout(this.drainTimer);
  }

  private get rateLimit(): number {
    const configured = Number(this.config.get<number>('EMAIL_RATE_LIMIT_PER_MINUTE', 20));
    return Number.isFinite(configured) ? Math.min(120, Math.max(1, Math.floor(configured))) : 20;
  }

  enqueue(messageIds: string[]) {
    for (const id of messageIds) {
      if (!this.queue.includes(id)) this.queue.push(id);
    }
    if (!this.drainTimer) {
      this.drainTimer = setTimeout(() => {
        this.drainTimer = null;
        void this.drain();
      }, 0);
    }
  }

  private canSendNow(): boolean {
    const now = Date.now();
    this.sentTimestamps = this.sentTimestamps.filter((timestamp) => now - timestamp < 60_000);
    return this.sentTimestamps.length < this.rateLimit;
  }

  private async incrementCampaign(
    campaignId: string | null,
    field: 'sentCount' | 'failedCount' | 'skippedCount',
  ) {
    if (!campaignId) return;
    await this.prisma.emailCampaign
      .update({ where: { id: campaignId }, data: { [field]: { increment: 1 } } })
      .catch(() => undefined);
  }

  private async markUnsendable(messageId: string, reason: string) {
    const message = await this.prisma.emailMessage.findUnique({ where: { id: messageId } });
    if (!message || message.status !== EmailMessageStatus.QUEUED) return;
    await this.prisma.emailMessage.update({
      where: { id: messageId },
      data: { status: EmailMessageStatus.FAILED, error: reason.slice(0, 400) },
    });
    if (message.recipientId) {
      await this.prisma.emailCampaignRecipient.updateMany({
        where: { id: message.recipientId },
        data: {
          status: CampaignRecipientStatus.SKIPPED,
          skipReason: reason.slice(0, 400),
        },
      });
    }
    await this.incrementCampaign(message.campaignId, 'skippedCount');
  }

  /** Re-checks consent and suppression at send time, not only when the campaign was created. */
  private async sendabilityReason(message: {
    leadId: string | null;
    contactId: string | null;
    toEmail: string;
  }): Promise<string | null> {
    const email = message.toEmail.toLowerCase();
    const suppression = await this.prisma.emailSuppression.findUnique({ where: { email } });
    if (suppression) {
      return `Recipient is suppressed (${String(suppression.reason ?? 'suppressed').toLowerCase()}).`;
    }
    if (message.leadId) {
      const lead = await this.prisma.lead.findUnique({
        where: { id: message.leadId },
        select: { marketingConsent: true, unsubscribedAt: true },
      });
      if (!lead?.marketingConsent || lead.unsubscribedAt) {
        return 'Recipient marketing consent is no longer valid.';
      }
    } else if (message.contactId) {
      const contact = await this.prisma.contact.findUnique({
        where: { id: message.contactId },
        select: { marketingConsent: true, unsubscribedAt: true },
      });
      if (!contact?.marketingConsent || contact.unsubscribedAt) {
        return 'Recipient marketing consent is no longer valid.';
      }
    } else {
      return 'Recipient is not linked to a CRM record with recorded consent.';
    }
    return null;
  }

  /** Public for deterministic unit tests with mocked provider and Prisma. */
  async processMessage(messageId: string): Promise<'sent' | 'failed' | 'skipped' | 'ignored'> {
    const message = await this.prisma.emailMessage.findUnique({ where: { id: messageId } });
    if (!message || message.status !== EmailMessageStatus.QUEUED) return 'ignored';

    if (message.campaignId) {
      const campaign = await this.prisma.emailCampaign.findUnique({
        where: { id: message.campaignId },
        select: { status: true },
      });
      if (campaign?.status === CampaignStatus.CANCELLED) {
        await this.markUnsendable(messageId, 'Campaign was cancelled before delivery.');
        return 'skipped';
      }
    }

    const reason = await this.sendabilityReason(message);
    if (reason) {
      await this.markUnsendable(messageId, reason);
      return 'skipped';
    }

    try {
      const result = await this.provider.send({
        to: message.toEmail,
        subject: message.subject,
        text: message.body,
        dedupeKey: message.dedupeKey,
      });
      await this.prisma.emailMessage.update({
        where: { id: messageId },
        data: {
          status: EmailMessageStatus.SENT,
          providerId: result.providerId,
          sentAt: new Date(),
          error: null,
        },
      });
      if (message.recipientId) {
        await this.prisma.emailCampaignRecipient.updateMany({
          where: { id: message.recipientId },
          data: {
            status: CampaignRecipientStatus.SENT,
            providerId: result.providerId,
            sentAt: new Date(),
            error: null,
          },
        });
      }
      await this.incrementCampaign(message.campaignId, 'sentCount');
      this.sentTimestamps.push(Date.now());
      return 'sent';
    } catch (error) {
      const errorMessage =
        error instanceof Error && error.message.length < 300
          ? error.message
          : 'Email provider delivery failed.';
      await this.prisma.emailMessage.update({
        where: { id: messageId },
        data: { status: EmailMessageStatus.FAILED, error: errorMessage },
      });
      if (message.recipientId) {
        await this.prisma.emailCampaignRecipient.updateMany({
          where: { id: message.recipientId },
          data: { status: CampaignRecipientStatus.FAILED, error: errorMessage },
        });
      }
      await this.incrementCampaign(message.campaignId, 'failedCount');
      this.logger.warn(`Email message ${messageId} failed to send`);
      return 'failed';
    }
  }

  private async drain() {
    if (this.draining) return;
    if (!this.provider.isConfigured()) return;
    this.draining = true;
    try {
      while (this.queue.length && this.canSendNow()) {
        const messageId = this.queue.shift()!;
        try {
          await this.processMessage(messageId);
        } catch (error) {
          this.logger.error(`Queue processing failed for ${messageId}: ${String(error)}`);
          await this.prisma.emailMessage
            .update({
              where: { id: messageId },
              data: {
                status: EmailMessageStatus.FAILED,
                error: 'Queue processing failed. The message was not delivered.',
              },
            })
            .catch(() => undefined);
        }
      }
    } finally {
      this.draining = false;
    }
  }

  /** Used by webhook bounce/complaint handling to stop future sends. */
  async suppress(email: string, reason: SuppressionReason) {
    await this.prisma.emailSuppression.upsert({
      where: { email: email.toLowerCase() },
      update: { reason, source: 'provider-webhook' },
      create: { email: email.toLowerCase(), reason, source: 'provider-webhook' },
    });
    await this.prisma.lead.updateMany({
      where: { email: { equals: email, mode: 'insensitive' } },
      data: { marketingConsent: false, unsubscribedAt: new Date() },
    });
    await this.prisma.contact.updateMany({
      where: { email: { equals: email, mode: 'insensitive' } },
      data: { marketingConsent: false, unsubscribedAt: new Date() },
    });
  }
}
