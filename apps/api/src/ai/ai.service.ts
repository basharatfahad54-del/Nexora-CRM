import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { AuthUser } from '../common/interfaces/auth-user';

@Injectable()
export class AiService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  private async callProvider(apiKey: string, prompt: string): Promise<string> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20_000);
    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: this.config.get<string>('OPENAI_MODEL', 'gpt-4o-mini'),
          temperature: 0.2,
          messages: [
            {
              role: 'system',
              content:
                'You assist a CRM. Use only the provided CRM facts. Never invent facts or credentials. Keep output concise and clearly label uncertainty.',
            },
            { role: 'user', content: prompt },
          ],
        }),
        signal: controller.signal,
      });
      if (!response.ok) {
        throw new BadRequestException('AI provider request failed');
      }
      const payload = await response.json() as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const content = payload.choices?.[0]?.message?.content?.trim();
      if (!content) throw new BadRequestException('AI provider returned an empty response');
      return content;
    } finally {
      clearTimeout(timeout);
    }
  }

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
    const apiKey = this.config.get<string>('OPENAI_API_KEY');
    if (!apiKey || apiKey.startsWith('sk-your') || apiKey.length < 20) {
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
      const summary = await this.callProvider(
        apiKey,
        `Create a concise sales lead summary from these CRM facts only:\n${parts.join('\n')}`,
      );
      return { configured: true, message: 'Summary generated.', summary };
    } catch (error) {
      if (error instanceof BadRequestException) throw error;
      return {
        configured: true,
        message: 'AI provider timed out or was unavailable. No CRM data was changed.',
        summary: null,
      };
    }
  }

  async generateEmailDraft(user: AuthUser, leadId: string, bodyHint?: string) {
    const lead = await this.getLeadForUser(user, leadId);
    const apiKey = this.config.get<string>('OPENAI_API_KEY');
    if (!apiKey || apiKey.startsWith('sk-your') || apiKey.length < 20) {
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
      const draft = await this.callProvider(
        apiKey,
        `Write an editable professional sales follow-up email using only these facts:\n${facts}\nWriter identity: ${user.email}\nUser hint: ${bodyHint || 'No additional hint'}\nFormat exactly:\nSubject: ...\n\n[Email body]`,
      );
      return { configured: true, message: 'Draft generated. Review it before sending.', draft };
    } catch (error) {
      if (error instanceof BadRequestException) throw error;
      return {
        configured: true,
        message: 'AI provider timed out or was unavailable. No email was sent.',
        draft: null,
      };
    }
  }
}
