import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuthUser } from '../common/interfaces/auth-user';
import { AiClientService } from './ai-client.service';

@Injectable()
export class AiService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly aiClient: AiClientService,
  ) {}

  private async getLeadForUser(user: AuthUser, leadId: string) {
    const lead = await this.prisma.lead.findFirst({
      where: {
        id: leadId,
        archivedAt: null,
        ...(user.role === 'ADMIN' || user.role === 'SALES_MANAGER' ? {} : { assignedToId: user.id }),
      },
      include: {
        company: { select: { name: true } },
        assignedTo: { select: { name: true } },
      },
    });
    if (!lead) throw new NotFoundException('Lead not found or not accessible');
    return lead;
  }

  async generateLeadSummary(user: AuthUser, leadId: string) {
    const lead = await this.getLeadForUser(user, leadId);
    if (!this.aiClient.isConfigured()) {
      return {
        configured: false,
        message: 'AI is not configured. Set OPENAI_API_KEY on the server to enable AI summaries.',
        summary: null,
      };
    }
    const parts: string[] = [];
    parts.push(`Lead: ${lead.name}.`);
    if (lead.companyName || lead.company?.name) parts.push(`Company: ${lead.companyName || lead.company?.name}.`);
    if (lead.email) parts.push(`Email: ${lead.email}.`);
    if (lead.status) parts.push(`Status: ${lead.status}.`);
    if (lead.priority) parts.push(`Priority: ${lead.priority}.`);
    if (lead.notes) parts.push(`Notes: ${lead.notes}`);
    try {
      const summary = await this.aiClient.complete(
        `Create a concise sales lead summary from these CRM facts only:\n${parts.join('\n')}`,
      );
      return { configured: true, message: 'Summary generated.', summary };
    } catch {
      return {
        configured: true,
        message: 'AI provider timed out or was unavailable. No CRM data was changed.',
        summary: null,
      };
    }
  }

  async generateEmailDraft(user: AuthUser, leadId: string, bodyHint?: string) {
    const lead = await this.getLeadForUser(user, leadId);
    if (!this.aiClient.isConfigured()) {
      return {
        configured: false,
        message: 'AI is not configured. Set OPENAI_API_KEY on the server to enable email draft generation.',
        draft: null,
      };
    }
    const company = lead.companyName || lead.company?.name;
    const facts = [
      `Lead name: ${lead.name}`,
      lead.email ? `Lead email: ${lead.email}` : null,
      company ? `Company: ${company}` : null,
      `Lead status: ${lead.status}`,
      lead.notes ? `CRM notes: ${lead.notes}` : null,
    ].filter(Boolean).join('\n');
    try {
      const draft = await this.aiClient.complete(
        `Write an editable professional sales follow-up email using only these facts:\n${facts}\nWriter identity: ${user.email}\nUser hint: ${bodyHint || 'No additional hint'}\nFormat exactly:\nSubject: ...\n\n[Email body]`,
      );
      return { configured: true, message: 'Draft generated. Review it before sending.', draft };
    } catch {
      return {
        configured: true,
        message: 'AI provider timed out or was unavailable. No email was sent.',
        draft: null,
      };
    }
  }
}
