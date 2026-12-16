import {
  ForbiddenException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, timingSafeEqual } from 'crypto';
import {
  EmailEventType,
  EmailMessageStatus,
  Prisma,
  SuppressionReason,
} from '@prisma/client';
import type { Request } from 'express';
import { PrismaService } from '../prisma/prisma.service';
import { EmailQueueService } from './email-queue.service';

type RawRequest = Request & { rawBody?: Buffer };

const EVENT_MAP: Record<string, EmailEventType> = {
  'email.delivered': EmailEventType.DELIVERED,
  delivered: EmailEventType.DELIVERED,
  'email.bounced': EmailEventType.BOUNCE,
  bounced: EmailEventType.BOUNCE,
  bounce: EmailEventType.BOUNCE,
  'email.complained': EmailEventType.COMPLAINT,
  complained: EmailEventType.COMPLAINT,
  complaint: EmailEventType.COMPLAINT,
  'email.opened': EmailEventType.OPEN,
  opened: EmailEventType.OPEN,
  'email.clicked': EmailEventType.CLICK,
  clicked: EmailEventType.CLICK,
};

@Injectable()
export class EmailWebhookService {
  private readonly logger = new Logger(EmailWebhookService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly queue: EmailQueueService,
  ) {}

  private signatureMatches(
    secret: string,
    id: string,
    timestamp: string,
    body: string,
    signatureHeader: string,
  ): boolean {
    const signedContent = `${id}.${timestamp}.${body}`;
    const candidates = [Buffer.from(secret, 'utf8')];
    const encoded = secret.replace(/^whsec_/i, '');
    const decoded = Buffer.from(encoded, 'base64');
    if (decoded.length && decoded.toString('base64') === encoded) candidates.push(decoded);

    const providedSignatures = signatureHeader
      .split(' ')
      .map((value) => (value.startsWith('v1,') ? value.slice(3) : value))
      .filter(Boolean);

    for (const key of candidates) {
      const expected = createHmac('sha256', key).update(signedContent).digest();
      for (const provided of providedSignatures) {
        const actual = Buffer.from(provided, 'base64');
        if (actual.length === expected.length && timingSafeEqual(actual, expected)) return true;
      }
    }
    return false;
  }

  verify(req: RawRequest) {
    const secret = this.config.get<string>('RESEND_WEBHOOK_SECRET')?.trim();
    if (!secret) {
      throw new ServiceUnavailableException('Webhook secret is not configured on the server.');
    }
    const id = String(req.headers['svix-id'] ?? '');
    const timestamp = String(req.headers['svix-timestamp'] ?? '');
    const signature = String(req.headers['svix-signature'] ?? '');
    const rawBody = req.rawBody?.toString('utf8');
    if (!id || !timestamp || !signature || !rawBody) {
      throw new ForbiddenException('Webhook signature headers are missing.');
    }
    const seconds = Number(timestamp);
    if (!Number.isFinite(seconds) || Math.abs(Date.now() / 1000 - seconds) > 300) {
      throw new ForbiddenException('Webhook timestamp is outside the allowed window.');
    }
    if (!this.signatureMatches(secret, id, timestamp, rawBody, signature)) {
      throw new ForbiddenException('Webhook signature is invalid.');
    }
  }

  async handle(payload: Record<string, unknown>) {
    const eventType = EVENT_MAP[String(payload.type ?? '')];
    if (!eventType) return { received: true, matched: false };

    const data = (payload.data && typeof payload.data === 'object' ? payload.data : {}) as Record<
      string,
      unknown
    >;
    const providerId = String(data.email_id ?? data.id ?? payload.id ?? '').trim();
    if (!providerId) return { received: true, matched: false };

    const message = await this.prisma.emailMessage.findFirst({ where: { providerId } });
    if (!message) return { received: true, matched: false };

    const occurredAtRaw = payload.created_at ?? data.created_at ?? payload.timestamp;
    const parsedDate = occurredAtRaw ? new Date(String(occurredAtRaw)) : new Date();
    const occurredAt = Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate;

    const duplicate = await this.prisma.emailEvent.findFirst({
      where: { messageId: message.id, type: eventType, occurredAt },
    });
    if (!duplicate) {
      await this.prisma.emailEvent.create({
        data: {
          messageId: message.id,
          type: eventType,
          occurredAt,
          payload: payload as Prisma.InputJsonValue,
        },
      });
    }

    if (eventType === EmailEventType.DELIVERED) {
      await this.prisma.emailMessage.update({
        where: { id: message.id },
        data: { status: EmailMessageStatus.DELIVERED, deliveredAt: occurredAt },
      });
      if (message.recipientId) {
        await this.prisma.emailCampaignRecipient.updateMany({
          where: { id: message.recipientId },
          data: { status: 'DELIVERED' },
        });
      }
    } else if (
      eventType === EmailEventType.BOUNCE ||
      eventType === EmailEventType.COMPLAINT
    ) {
      const reason =
        eventType === EmailEventType.BOUNCE
          ? SuppressionReason.BOUNCE
          : SuppressionReason.COMPLAINT;
      await this.prisma.emailMessage.update({
        where: { id: message.id },
        data: {
          status:
            eventType === EmailEventType.BOUNCE
              ? EmailMessageStatus.BOUNCED
              : EmailMessageStatus.COMPLAINED,
          bouncedAt: eventType === EmailEventType.BOUNCE ? occurredAt : undefined,
        },
      });
      if (message.recipientId) {
        await this.prisma.emailCampaignRecipient.updateMany({
          where: { id: message.recipientId },
          data: {
            status: eventType === EmailEventType.BOUNCE ? 'BOUNCED' : 'FAILED',
            skipReason: `Provider reported ${eventType.toLowerCase()}`,
          },
        });
      }
      await this.queue.suppress(message.toEmail, reason);
      await this.prisma.auditLog.create({
        data: {
          action: 'email.suppressed',
          entityType: 'email_message',
          entityId: message.id,
          metadata: { reason, source: 'provider-webhook' } as Prisma.InputJsonValue,
        },
      });
      this.logger.warn(`Email address suppressed after ${eventType.toLowerCase()} event`);
    }

    return { received: true, matched: true, eventType };
  }
}
