import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, createHmac, timingSafeEqual } from 'crypto';
import {
  CampaignRecipientStatus,
  CampaignStatus,
  EmailMessageStatus,
  EmailTemplateType,
  Prisma,
  SuppressionReason,
} from '@prisma/client';
import { AuthUser } from '../common/interfaces/auth-user';
import { paginated } from '../common/scope';
import { PrismaService } from '../prisma/prisma.service';
import { AiClientService } from '../ai/ai-client.service';
import {
  AddSuppressionDto,
  CampaignQueryDto,
  CreateCampaignDto,
  CreateTemplateDto,
  GenerateEmailDto,
  MessageQueryDto,
  SendEmailDto,
  SetConsentDto,
  UpdateCampaignDto,
  UpdateTemplateDto,
} from './dto/email.dto';
import { EmailProviderService } from './email-provider.service';
import { EmailGenerationService } from './email-generation.service';
import { EmailQueueService } from './email-queue.service';
import {
  personalizationValues,
  prepareBody,
  RecipientFacts,
} from './email-templating';

type RecipientType = 'LEAD' | 'CONTACT';

interface RecipientContext extends RecipientFacts {
  marketingConsent: boolean;
  unsubscribedAt: Date | null;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const isValidEmail = (value?: string | null): boolean =>
  Boolean(value && EMAIL_RE.test(value.trim()) && value.trim().length <= 254);

@Injectable()
export class EmailService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly provider: EmailProviderService,
    private readonly generation: EmailGenerationService,
    private readonly queue: EmailQueueService,
    private readonly aiClient: AiClientService,
  ) {}

  private canManage(user: AuthUser): boolean {
    return user.role === 'ADMIN' || user.role === 'SALES_MANAGER';
  }

  private async getRecipient(
    user: AuthUser,
    type: RecipientType,
    id: string,
  ): Promise<RecipientContext> {
    if (type === 'LEAD') {
      const lead = await this.prisma.lead.findFirst({
        where: {
          id,
          archivedAt: null,
          ...(this.canManage(user) ? {} : { assignedToId: user.id }),
        },
        include: { company: { select: { name: true } } },
      });
      if (!lead) throw new NotFoundException('Recipient not found or not accessible');
      const name = lead.name.trim();
      const [firstName, ...rest] = name.split(/\s+/).filter(Boolean);
      return {
        id: lead.id,
        recipientType: 'LEAD',
        name,
        firstName: firstName ?? '',
        lastName: rest.join(' '),
        email: (lead.email ?? '').trim().toLowerCase(),
        company: (lead.companyName ?? lead.company?.name ?? '').trim(),
        jobTitle: '',
        source: lead.source,
        status: lead.status,
        marketingConsent: lead.marketingConsent,
        unsubscribedAt: lead.unsubscribedAt,
      };
    }

    const contact = await this.prisma.contact.findFirst({
      where: {
        id,
        archivedAt: null,
        ...(this.canManage(user) ? {} : { ownerId: user.id }),
      },
      include: { company: { select: { name: true } } },
    });
    if (!contact) throw new NotFoundException('Recipient not found or not accessible');
    return {
      id: contact.id,
      recipientType: 'CONTACT',
      name: `${contact.firstName} ${contact.lastName}`.trim(),
      firstName: contact.firstName,
      lastName: contact.lastName,
      email: (contact.email ?? '').trim().toLowerCase(),
      company: (contact.company?.name ?? '').trim(),
      jobTitle: (contact.jobTitle ?? '').trim(),
      source: '',
      status: '',
      marketingConsent: contact.marketingConsent,
      unsubscribedAt: contact.unsubscribedAt,
    };
  }

  private async assertSendable(recipient: RecipientContext): Promise<void> {
    if (!isValidEmail(recipient.email)) {
      throw new BadRequestException('Recipient does not have a valid email address.');
    }
    if (!recipient.marketingConsent || recipient.unsubscribedAt) {
      throw new ForbiddenException(
        'Recipient has not granted marketing consent or has unsubscribed. No email was sent.',
      );
    }
    const suppression = await this.prisma.emailSuppression.findUnique({
      where: { email: recipient.email },
    });
    if (suppression) {
      throw new ForbiddenException(
        `Recipient is on the suppression list (${suppression.reason.toLowerCase()}). No email was sent.`,
      );
    }
  }

  private unsubscribeToken(email: string): string {
    const normalized = email.trim().toLowerCase();
    const payload = Buffer.from(normalized, 'utf8')
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
    const secret =
      this.config.get<string>('EMAIL_UNSUBSCRIBE_SECRET') ||
      this.config.get<string>('AUTH_SECRET') ||
      'dev-secret-change-me';
    const signature = createHmac('sha256', secret).update(payload).digest('hex');
    return `${payload}.${signature}`;
  }

  private verifyUnsubscribeToken(token: string): string | null {
    const [payload, provided] = String(token ?? '').split('.');
    if (!payload || !provided) return null;
    const secret =
      this.config.get<string>('EMAIL_UNSUBSCRIBE_SECRET') ||
      this.config.get<string>('AUTH_SECRET') ||
      'dev-secret-change-me';
    const expected = createHmac('sha256', secret).update(payload).digest('hex');
    const expectedBuffer = Buffer.from(expected, 'hex');
    const providedBuffer = Buffer.from(provided, 'hex');
    if (
      providedBuffer.length !== expectedBuffer.length ||
      !timingSafeEqual(providedBuffer, expectedBuffer)
    ) {
      return null;
    }
    const email = Buffer.from(
      payload.replace(/-/g, '+').replace(/_/g, '/'),
      'base64',
    )
      .toString('utf8')
      .toLowerCase();
    return isValidEmail(email) ? email : null;
  }

  private unsubscribeLink(email: string): string {
    const base =
      this.config.get<string>('APP_URL') ||
      this.config.get<string>('NEXT_PUBLIC_APP_URL') ||
      'http://localhost:3000';
    const token = encodeURIComponent(this.unsubscribeToken(email));
    return `${base.replace(/\/$/, '')}/unsubscribe?token=${token}`;
  }

  private renderForRecipient(
    subject: string,
    body: string,
    recipient: RecipientContext,
  ): { subject: string; body: string } {
    const link = this.unsubscribeLink(recipient.email);
    const values = personalizationValues(recipient, link);
    return {
      subject: prepareBody(subject, values, link).split('\n')[0],
      body: prepareBody(body, values, link),
    };
  }

  status() {
    return {
      email: this.provider.status(),
      ai: {
        configured: this.aiClient.isConfigured(),
        model: this.config.get<string>('OPENAI_MODEL', 'gpt-4o-mini'),
      },
    };
  }

  async generateEmail(user: AuthUser, dto: GenerateEmailDto) {
    const recipient = await this.getRecipient(user, dto.recipientType, dto.recipientId);
    await this.assertSendable(recipient);
    const draft = await this.generation.generate(
      recipient,
      dto.templateType,
      dto.tone,
      dto.hint,
    );
    return {
      recipient: {
        id: recipient.id,
        type: recipient.recipientType,
        name: recipient.name,
        email: recipient.email,
        company: recipient.company,
      },
      ...draft,
    };
  }

  async listRecipients(user: AuthUser, type: RecipientType, search?: string) {
    const term = search?.trim();
    const suppressed = new Set(
      (await this.prisma.emailSuppression.findMany({ select: { email: true } })).map((s) =>
        s.email.toLowerCase(),
      ),
    );
    if (type === 'LEAD') {
      const leads = await this.prisma.lead.findMany({
        where: {
          archivedAt: null,
          ...(this.canManage(user) ? {} : { assignedToId: user.id }),
          ...(term
            ? {
                OR: [
                  { name: { contains: term, mode: 'insensitive' as const } },
                  { email: { contains: term, mode: 'insensitive' as const } },
                  { companyName: { contains: term, mode: 'insensitive' as const } },
                ],
              }
            : {}),
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
        select: {
          id: true,
          name: true,
          email: true,
          companyName: true,
          marketingConsent: true,
          unsubscribedAt: true,
        },
      });
      return leads.map((lead) => ({
        id: lead.id,
        type: 'LEAD' as const,
        name: lead.name,
        email: lead.email,
        company: lead.companyName,
        consent: lead.marketingConsent,
        sendable:
          Boolean(lead.email && isValidEmail(lead.email)) &&
          lead.marketingConsent &&
          !lead.unsubscribedAt &&
          !suppressed.has((lead.email ?? '').toLowerCase()),
      }));
    }

    const contacts = await this.prisma.contact.findMany({
      where: {
        archivedAt: null,
        ...(this.canManage(user) ? {} : { ownerId: user.id }),
        ...(term
          ? {
              OR: [
                { firstName: { contains: term, mode: 'insensitive' as const } },
                { lastName: { contains: term, mode: 'insensitive' as const } },
                { email: { contains: term, mode: 'insensitive' as const } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        marketingConsent: true,
        unsubscribedAt: true,
        company: { select: { name: true } },
      },
    });
    return contacts.map((contact) => ({
      id: contact.id,
      type: 'CONTACT' as const,
      name: `${contact.firstName} ${contact.lastName}`.trim(),
      email: contact.email,
      company: contact.company?.name ?? null,
      consent: contact.marketingConsent,
      sendable:
        Boolean(contact.email && isValidEmail(contact.email)) &&
        contact.marketingConsent &&
        !contact.unsubscribedAt &&
        !suppressed.has((contact.email ?? '').toLowerCase()),
    }));
  }

  private async findCampaign(user: AuthUser, id: string) {
    const campaign = await this.prisma.emailCampaign.findUnique({
      where: { id },
      include: {
        createdBy: { select: { id: true, name: true, email: true } },
        approvedBy: { select: { id: true, name: true, email: true } },
        template: { select: { id: true, name: true, type: true } },
        recipients: { orderBy: { createdAt: 'asc' } },
      },
    });
    if (!campaign) throw new NotFoundException('Campaign not found');
    if (!this.canManage(user) && campaign.createdById !== user.id) {
      throw new ForbiddenException('Campaign not accessible');
    }
    return campaign;
  }

  async listCampaigns(user: AuthUser, query: CampaignQueryDto) {
    const where: Prisma.EmailCampaignWhereInput = {
      ...(this.canManage(user) ? {} : { createdById: user.id }),
      ...(query.status ? { status: query.status as CampaignStatus } : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.emailCampaign.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: ((query.page ?? 1) - 1) * (query.pageSize ?? 20),
        take: query.pageSize ?? 20,
        include: {
          createdBy: { select: { id: true, name: true } },
          _count: { select: { recipients: true } },
        },
      }),
      this.prisma.emailCampaign.count({ where }),
    ]);
    return paginated(items, total, query.page ?? 1, query.pageSize ?? 20);
  }

  async getCampaign(user: AuthUser, id: string) {
    return this.findCampaign(user, id);
  }

  async previewCampaign(user: AuthUser, id: string) {
    const campaign = await this.findCampaign(user, id);
    const previews: Array<{
      recipientId: string;
      email: string;
      name: string;
      status: string;
      skipReason: string | null;
      subject?: string;
      body?: string;
    }> = [];
    for (const recipient of campaign.recipients.slice(0, 25)) {
      const base = {
        recipientId: recipient.id,
        email: recipient.email,
        name: recipient.displayName ?? recipient.email,
        status: recipient.status,
        skipReason: recipient.skipReason,
      };
      if (recipient.status === 'SKIPPED') {
        previews.push(base);
        continue;
      }
      const recipientContext = await this.getRecipient(
        user,
        recipient.recipientType as RecipientType,
        recipient.recipientId,
      );
      previews.push({ ...base, ...this.renderForRecipient(campaign.subject, campaign.body, recipientContext) });
    }
    return { campaign, previews };
  }

  async createCampaign(user: AuthUser, dto: CreateCampaignDto) {
    if (dto.templateId) {
      const template = await this.prisma.emailTemplate.findFirst({
        where: { id: dto.templateId, isActive: true },
        select: { id: true },
      });
      if (!template) throw new NotFoundException('Email template not found');
    }
    const scheduledAt = dto.scheduledAt ? new Date(dto.scheduledAt) : null;
    if (dto.scheduledAt && Number.isNaN(scheduledAt!.getTime())) {
      throw new BadRequestException('scheduledAt must be a valid ISO date');
    }

    const campaign = await this.prisma.emailCampaign.create({
      data: {
        name: dto.name.trim(),
        status: CampaignStatus.DRAFT,
        recipientType: dto.recipientType,
        templateId: dto.templateId,
        templateType: dto.templateType,
        tone: dto.tone,
        subject: dto.subject.trim(),
        body: dto.body,
        scheduledAt,
        createdById: user.id,
      },
    });

    const recipientData: Prisma.EmailCampaignRecipientCreateManyInput[] = [];
    for (const recipientId of Array.from(new Set(dto.recipientIds))) {
      let recipient: RecipientContext;
      try {
        recipient = await this.getRecipient(user, dto.recipientType, recipientId);
      } catch {
        recipientData.push({
          campaignId: campaign.id,
          recipientType: dto.recipientType,
          recipientId,
          email: '',
          displayName: 'Unavailable recipient',
          personalization: {} as Prisma.InputJsonValue,
          status: CampaignRecipientStatus.SKIPPED,
          dedupeKey: `${campaign.id}:${dto.recipientType}:${recipientId}`,
          skipReason: 'Recipient not found or not accessible',
        });
        continue;
      }
      let skipReason: string | null = null;
      try {
        await this.assertSendable(recipient);
      } catch (error) {
        skipReason = error instanceof Error ? error.message : 'Recipient is not eligible';
      }
      recipientData.push({
        campaignId: campaign.id,
        recipientType: dto.recipientType,
        recipientId,
        email: recipient.email,
        displayName: recipient.name,
        personalization: personalizationValues(recipient, '').email
          ? ({
              first_name: recipient.firstName,
              last_name: recipient.lastName,
              name: recipient.name,
              company: recipient.company,
              job_title: recipient.jobTitle,
            } as Prisma.InputJsonValue)
          : ({} as Prisma.InputJsonValue),
        status: skipReason ? CampaignRecipientStatus.SKIPPED : CampaignRecipientStatus.PENDING,
        dedupeKey: `${campaign.id}:${dto.recipientType}:${recipient.id}`,
        skipReason,
      });
    }

    await this.prisma.emailCampaignRecipient.createMany({ data: recipientData, skipDuplicates: true });
    const skippedCount = recipientData.filter(
      (r) => r.status === CampaignRecipientStatus.SKIPPED,
    ).length;
    await this.prisma.emailCampaign.update({
      where: { id: campaign.id },
      data: { totalRecipients: recipientData.length, skippedCount },
    });
    await this.prisma.auditLog.create({
      data: {
        actorId: user.id,
        action: 'campaign.created',
        entityType: 'email_campaign',
        entityId: campaign.id,
        metadata: { recipients: recipientData.length, skippedCount } as Prisma.InputJsonValue,
      },
    });
    return this.findCampaign(user, campaign.id);
  }

  async updateCampaign(user: AuthUser, id: string, dto: UpdateCampaignDto) {
    const campaign = await this.findCampaign(user, id);
    if (campaign.status !== CampaignStatus.DRAFT) {
      throw new BadRequestException('Only draft campaigns can be edited');
    }
    await this.prisma.emailCampaign.update({
      where: { id },
      data: {
        ...(dto.name ? { name: dto.name.trim() } : {}),
        ...(dto.subject ? { subject: dto.subject.trim() } : {}),
        ...(dto.body ? { body: dto.body } : {}),
        ...(dto.tone ? { tone: dto.tone } : {}),
      },
    });
    return this.findCampaign(user, id);
  }

  async approveCampaign(user: AuthUser, id: string) {
    if (!this.canManage(user)) {
      throw new ForbiddenException('Only admins and managers can approve campaigns');
    }
    const campaign = await this.findCampaign(user, id);
    if (campaign.status !== CampaignStatus.DRAFT) {
      throw new BadRequestException('Only draft campaigns can be approved');
    }
    await this.prisma.emailCampaign.update({
      where: { id },
      data: {
        status: CampaignStatus.APPROVED,
        approvedById: user.id,
        approvedAt: new Date(),
      },
    });
    await this.prisma.auditLog.create({
      data: {
        actorId: user.id,
        action: 'campaign.approved',
        entityType: 'email_campaign',
        entityId: id,
      },
    });
    return this.findCampaign(user, id);
  }

  async sendCampaign(user: AuthUser, id: string) {
    if (!this.canManage(user)) {
      throw new ForbiddenException('Only admins and managers can send campaigns');
    }
    if (!this.provider.isConfigured()) {
      throw new ServiceUnavailableException(
        'Email provider is not configured. Set EMAIL_PROVIDER, provider API key, and EMAIL_FROM on the server.',
      );
    }
    const campaign = await this.findCampaign(user, id);
    if (campaign.status !== CampaignStatus.APPROVED) {
      throw new BadRequestException('Campaign must be approved before sending');
    }
    if (campaign.scheduledAt && campaign.scheduledAt.getTime() > Date.now()) {
      throw new BadRequestException('Campaign is scheduled for a future time and cannot be sent yet');
    }

    const fromEmail = this.provider.fromAddress();
    const eligible = campaign.recipients.filter(
      (r) => r.status === CampaignRecipientStatus.PENDING,
    );
    const messageIds: string[] = [];
    let skipped = campaign.skippedCount;

    for (const recipient of eligible) {
      let context: RecipientContext;
      try {
        context = await this.getRecipient(
          user,
          recipient.recipientType as RecipientType,
          recipient.recipientId,
        );
        await this.assertSendable(context);
      } catch (error) {
        const reason = error instanceof Error ? error.message : 'Recipient is no longer eligible';
        await this.prisma.emailCampaignRecipient.update({
          where: { id: recipient.id },
          data: { status: CampaignRecipientStatus.SKIPPED, skipReason: reason.slice(0, 400) },
        });
        skipped += 1;
        continue;
      }

      const rendered = this.renderForRecipient(campaign.subject, campaign.body, context);
      const dedupeKey = createHash('sha256')
        .update(
          [
            'campaign',
            campaign.id,
            recipient.recipientId,
            context.email,
            rendered.subject,
            rendered.body,
          ].join('|'),
        )
        .digest('hex');
      const existing = await this.prisma.emailMessage.findUnique({ where: { dedupeKey } });
      if (existing) {
        await this.prisma.emailCampaignRecipient.update({
          where: { id: recipient.id },
          data: {
            status: CampaignRecipientStatus.SKIPPED,
            skipReason: 'A matching email was already queued for this recipient',
          },
        });
        skipped += 1;
        continue;
      }

      const message = await this.prisma.emailMessage.create({
        data: {
          campaignId: campaign.id,
          recipientId: recipient.id,
          leadId: context.recipientType === 'LEAD' ? context.id : null,
          contactId: context.recipientType === 'CONTACT' ? context.id : null,
          createdById: user.id,
          fromEmail,
          toEmail: context.email,
          subject: rendered.subject,
          body: rendered.body,
          status: EmailMessageStatus.QUEUED,
          dedupeKey,
        },
      });
      await this.prisma.emailCampaignRecipient.update({
        where: { id: recipient.id },
        data: { status: CampaignRecipientStatus.QUEUED },
      });
      messageIds.push(message.id);
    }

    const status = messageIds.length ? CampaignStatus.SENDING : CampaignStatus.FAILED;
    await this.prisma.emailCampaign.update({
      where: { id },
      data: {
        status,
        sentAt: messageIds.length ? new Date() : null,
        skippedCount: skipped,
        failureReason: messageIds.length ? null : 'No eligible recipients were available to send.',
      },
    });
    await this.prisma.auditLog.create({
      data: {
        actorId: user.id,
        action: 'campaign.sent',
        entityType: 'email_campaign',
        entityId: id,
        metadata: { queued: messageIds.length, skipped } as Prisma.InputJsonValue,
      },
    });
    this.queue.enqueue(messageIds);
    return { status, queued: messageIds.length, skipped, messageIds };
  }

  async cancelCampaign(user: AuthUser, id: string) {
    if (!this.canManage(user)) {
      throw new ForbiddenException('Only admins and managers can cancel campaigns');
    }
    const campaign = await this.findCampaign(user, id);
    if (campaign.status === CampaignStatus.SENT || campaign.status === CampaignStatus.CANCELLED) {
      throw new BadRequestException('Campaign cannot be cancelled in its current state');
    }
    await this.prisma.$transaction([
      this.prisma.emailCampaign.update({
        where: { id },
        data: { status: CampaignStatus.CANCELLED, failureReason: 'Cancelled by user' },
      }),
      this.prisma.emailCampaignRecipient.updateMany({
        where: {
          campaignId: id,
          status: {
            in: [CampaignRecipientStatus.PENDING, CampaignRecipientStatus.QUEUED],
          },
        },
        data: { status: CampaignRecipientStatus.SKIPPED, skipReason: 'Campaign was cancelled' },
      }),
    ]);
    await this.prisma.auditLog.create({
      data: {
        actorId: user.id,
        action: 'campaign.cancelled',
        entityType: 'email_campaign',
        entityId: id,
      },
    });
    return this.findCampaign(user, id);
  }

  async sendOne(user: AuthUser, dto: SendEmailDto) {
    if (!this.provider.isConfigured()) {
      throw new ServiceUnavailableException(
        'Email provider is not configured. Set EMAIL_PROVIDER, provider API key, and EMAIL_FROM on the server.',
      );
    }
    const recipient = await this.getRecipient(user, dto.recipientType, dto.recipientId);
    await this.assertSendable(recipient);
    const rendered = this.renderForRecipient(dto.subject, dto.body, recipient);
    const dayBucket = new Date().toISOString().slice(0, 10);
    const dedupeKey = createHash('sha256')
      .update(
        [
          'individual',
          recipient.recipientType,
          recipient.id,
          recipient.email,
          rendered.subject,
          rendered.body,
          dayBucket,
        ].join('|'),
      )
      .digest('hex');
    const existing = await this.prisma.emailMessage.findUnique({ where: { dedupeKey } });
    if (existing) {
      return {
        duplicate: true,
        message: 'A matching email was already queued or sent to this recipient today.',
        data: existing,
      };
    }
    const message = await this.prisma.emailMessage.create({
      data: {
        recipientId: recipient.id,
        leadId: recipient.recipientType === 'LEAD' ? recipient.id : null,
        contactId: recipient.recipientType === 'CONTACT' ? recipient.id : null,
        createdById: user.id,
        fromEmail: this.provider.fromAddress(),
        toEmail: recipient.email,
        subject: rendered.subject,
        body: rendered.body,
        status: EmailMessageStatus.QUEUED,
        dedupeKey,
      },
    });
    await this.prisma.auditLog.create({
      data: {
        actorId: user.id,
        action: 'email.approved',
        entityType: 'email_message',
        entityId: message.id,
        metadata: { toEmail: message.toEmail } as Prisma.InputJsonValue,
      },
    });
    this.queue.enqueue([message.id]);
    return { duplicate: false, message: 'Email approved and queued for delivery.', data: message };
  }

  async listMessages(user: AuthUser, query: MessageQueryDto) {
    const where: Prisma.EmailMessageWhereInput = {
      ...(this.canManage(user) ? {} : { createdById: user.id }),
      ...(query.campaignId ? { campaignId: query.campaignId } : {}),
      ...(query.status ? { status: query.status as EmailMessageStatus } : {}),
      ...(query.search
        ? {
            OR: [
              { toEmail: { contains: query.search, mode: 'insensitive' as const } },
              { subject: { contains: query.search, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.emailMessage.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: ((query.page ?? 1) - 1) * (query.pageSize ?? 20),
        take: query.pageSize ?? 20,
        include: {
          campaign: { select: { id: true, name: true, status: true } },
          createdBy: { select: { id: true, name: true } },
          events: { orderBy: { occurredAt: 'desc' }, take: 5 },
        },
      }),
      this.prisma.emailMessage.count({ where }),
    ]);
    return paginated(items, total, query.page ?? 1, query.pageSize ?? 20);
  }

  async retryMessage(user: AuthUser, id: string) {
    if (!this.provider.isConfigured()) {
      throw new ServiceUnavailableException('Email provider is not configured on the server.');
    }
    const message = await this.prisma.emailMessage.findUnique({ where: { id } });
    if (!message) throw new NotFoundException('Email message not found');
    if (!this.canManage(user) && message.createdById !== user.id) {
      throw new ForbiddenException('Email message not accessible');
    }
    if (message.status !== EmailMessageStatus.FAILED) {
      throw new BadRequestException('Only failed messages can be retried');
    }
    const email = message.toEmail.toLowerCase();
    const suppression = await this.prisma.emailSuppression.findUnique({ where: { email } });
    if (suppression) {
      throw new ForbiddenException(`Recipient is suppressed (${suppression.reason.toLowerCase()}).`);
    }
    await this.prisma.emailMessage.update({
      where: { id },
      data: { status: EmailMessageStatus.QUEUED, error: null },
    });
    this.queue.enqueue([id]);
    await this.prisma.auditLog.create({
      data: {
        actorId: user.id,
        action: 'email.retried',
        entityType: 'email_message',
        entityId: id,
      },
    });
    return { id, status: EmailMessageStatus.QUEUED };
  }

  async listTemplates(user: AuthUser) {
    return this.prisma.emailTemplate.findMany({
      where: this.canManage(user)
        ? {}
        : { OR: [{ isActive: true }, { createdById: user.id }] },
      orderBy: [{ isActive: 'desc' }, { name: 'asc' }],
      include: { createdBy: { select: { id: true, name: true } } },
    });
  }

  async createTemplate(user: AuthUser, dto: CreateTemplateDto) {
    return this.prisma.emailTemplate.create({
      data: {
        name: dto.name.trim(),
        type: dto.type,
        tone: dto.tone,
        subject: dto.subject.trim(),
        body: dto.body,
        description: dto.description,
        createdById: user.id,
      },
    });
  }

  async updateTemplate(user: AuthUser, id: string, dto: UpdateTemplateDto) {
    const template = await this.prisma.emailTemplate.findUnique({ where: { id } });
    if (!template) throw new NotFoundException('Email template not found');
    if (!this.canManage(user) && template.createdById !== user.id) {
      throw new ForbiddenException('Template not accessible');
    }
    return this.prisma.emailTemplate.update({
      where: { id },
      data: {
        ...(dto.name ? { name: dto.name.trim() } : {}),
        ...(dto.type ? { type: dto.type } : {}),
        ...(dto.tone ? { tone: dto.tone } : {}),
        ...(dto.subject ? { subject: dto.subject.trim() } : {}),
        ...(dto.body ? { body: dto.body } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      },
    });
  }

  async setConsent(user: AuthUser, dto: SetConsentDto) {
    const recipient = await this.getRecipient(user, dto.recipientType, dto.recipientId);
    const updatedAt = new Date();
    if (dto.recipientType === 'LEAD') {
      await this.prisma.lead.update({
        where: { id: recipient.id },
        data: {
          marketingConsent: dto.consent,
          consentUpdatedAt: updatedAt,
          unsubscribedAt: dto.consent ? null : updatedAt,
        },
      });
    } else {
      await this.prisma.contact.update({
        where: { id: recipient.id },
        data: {
          marketingConsent: dto.consent,
          consentUpdatedAt: updatedAt,
          unsubscribedAt: dto.consent ? null : updatedAt,
        },
      });
    }
    if (!dto.consent && recipient.email) {
      await this.prisma.emailSuppression.upsert({
        where: { email: recipient.email },
        update: { reason: SuppressionReason.UNSUBSCRIBED, source: 'consent-update' },
        create: {
          email: recipient.email,
          reason: SuppressionReason.UNSUBSCRIBED,
          source: 'consent-update',
        },
      });
    }
    await this.prisma.auditLog.create({
      data: {
        actorId: user.id,
        action: dto.consent ? 'consent.granted' : 'consent.revoked',
        entityType: dto.recipientType.toLowerCase(),
        entityId: recipient.id,
      },
    });
    return {
      id: recipient.id,
      type: dto.recipientType,
      consent: dto.consent,
      consentUpdatedAt: updatedAt,
    };
  }

  async listSuppressions() {
    return this.prisma.emailSuppression.findMany({
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
  }

  async addSuppression(user: AuthUser, dto: AddSuppressionDto) {
    if (!this.canManage(user)) {
      throw new ForbiddenException('Only admins and managers can manage suppressions');
    }
    const email = dto.email.trim().toLowerCase();
    if (!isValidEmail(email)) throw new BadRequestException('Invalid email address');
    const reason = dto.reason ?? SuppressionReason.MANUAL;
    const suppression = await this.prisma.emailSuppression.upsert({
      where: { email },
      update: { reason, source: 'manual' },
      create: { email, reason, source: 'manual' },
    });
    await this.prisma.$transaction([
      this.prisma.lead.updateMany({
        where: { email: { equals: email, mode: 'insensitive' } },
        data: { marketingConsent: false, unsubscribedAt: new Date() },
      }),
      this.prisma.contact.updateMany({
        where: { email: { equals: email, mode: 'insensitive' } },
        data: { marketingConsent: false, unsubscribedAt: new Date() },
      }),
    ]);
    await this.prisma.auditLog.create({
      data: {
        actorId: user.id,
        action: 'email.suppressed',
        entityType: 'email_suppression',
        entityId: suppression.id,
        metadata: { email, reason } as Prisma.InputJsonValue,
      },
    });
    return suppression;
  }

  async removeSuppression(user: AuthUser, email: string) {
    if (!this.canManage(user)) {
      throw new ForbiddenException('Only admins and managers can manage suppressions');
    }
    const normalized = email.trim().toLowerCase();
    await this.prisma.emailSuppression.deleteMany({ where: { email: normalized } });
    await this.prisma.auditLog.create({
      data: {
        actorId: user.id,
        action: 'email.unsuppressed',
        entityType: 'email_suppression',
        metadata: { email: normalized } as Prisma.InputJsonValue,
      },
    });
    return { email: normalized, removed: true };
  }

  async unsubscribeByToken(token: string) {
    const email = this.verifyUnsubscribeToken(token);
    if (!email) throw new BadRequestException('Unsubscribe link is invalid or has expired.');
    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.lead.updateMany({
        where: { email: { equals: email, mode: 'insensitive' } },
        data: { marketingConsent: false, unsubscribedAt: now, consentUpdatedAt: now },
      }),
      this.prisma.contact.updateMany({
        where: { email: { equals: email, mode: 'insensitive' } },
        data: { marketingConsent: false, unsubscribedAt: now, consentUpdatedAt: now },
      }),
    ]);
    await this.prisma.emailSuppression.upsert({
      where: { email },
      update: { reason: SuppressionReason.UNSUBSCRIBED, source: 'unsubscribe-link' },
      create: { email, reason: SuppressionReason.UNSUBSCRIBED, source: 'unsubscribe-link' },
    });
    await this.prisma.auditLog.create({
      data: {
        action: 'email.unsubscribed',
        entityType: 'email_suppression',
        metadata: { email, source: 'unsubscribe-link' } as Prisma.InputJsonValue,
      },
    });
    return email;
  }
}
