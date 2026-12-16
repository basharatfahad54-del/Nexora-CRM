import { Injectable } from '@nestjs/common';
import { EmailTemplateType, EmailTone } from '@prisma/client';
import { AiClientService } from '../ai/ai-client.service';
import { RecipientFacts } from './email-templating';

export interface GeneratedDraft {
  subject: string;
  body: string;
  aiGenerated: boolean;
  configured: boolean;
  factsUsed: string[];
  message: string;
}

const TONE_INSTRUCTION: Record<EmailTone, string> = {
  PROFESSIONAL: 'professional, concise, and respectful',
  FRIENDLY: 'warm and friendly while staying businesslike',
  CONCISE: 'very short and direct',
};

const TYPE_INSTRUCTION: Record<EmailTemplateType, string> = {
  INTRODUCTION: 'introduce Nexora CRM as a way to organize customer relationships',
  FOLLOW_UP: 'follow up on an existing CRM relationship without implying a specific prior conversation',
  PRODUCT_INQUIRY: 'offer to share product information without claiming the recipient requested it',
  MEETING_REQUEST: 'request a short conversation without asserting that one is already booked',
  CUSTOM: 'write a general outreach email',
};

const UNSUPPORTED_CLAIM_PATTERNS = [
  /\bi (?:noticed|saw|read|learned|understand)\b/i,
  /\byou (?:recently|just) (?:launched|announced|posted|shared|published)\b/i,
  /\bcongratulations\b/i,
  /\byour (?:latest|recent|new) (?:post|announcement|initiative|project)\b/i,
  /\bi (?:spoke|talked|met) with you\b/i,
  /\bas (?:we|i) (?:discussed|agreed|promised)\b/i,
  /\bper our (?:call|conversation|meeting)\b/i,
];

@Injectable()
export class EmailGenerationService {
  constructor(private readonly aiClient: AiClientService) {}

  private factLines(facts: RecipientFacts): string[] {
    const lines: string[] = [`Name: ${facts.name}`];
    if (facts.firstName) lines.push(`First name: ${facts.firstName}`);
    if (facts.company) lines.push(`Company: ${facts.company}`);
    if (facts.jobTitle) lines.push(`Job title: ${facts.jobTitle}`);
    if (facts.source) lines.push(`CRM lead source: ${facts.source}`);
    if (facts.status) lines.push(`CRM status: ${facts.status}`);
    if (facts.email) lines.push(`Email address: ${facts.email}`);
    return lines;
  }

  private groundedFallback(
    facts: RecipientFacts,
    type: EmailTemplateType,
    tone: EmailTone,
  ): Pick<GeneratedDraft, 'subject' | 'body'> {
    const greeting = facts.firstName ? `Hi ${facts.firstName},` : 'Hello,';
    const company = facts.company ? ` at ${facts.company}` : '';
    const closing = tone === 'FRIENDLY' ? 'Best,\nNexora Team' : 'Best regards,\nNexora Team';

    switch (type) {
      case EmailTemplateType.FOLLOW_UP:
        return {
          subject: `Following up${facts.company ? ` with ${facts.company}` : ''}`,
          body: `${greeting}\n\nI am following up on the relationship recorded in our CRM${company}. If now is not the right time, please let me know.\n\n${closing}`,
        };
      case EmailTemplateType.PRODUCT_INQUIRY:
        return {
          subject: `Nexora CRM information${facts.company ? ` for ${facts.company}` : ''}`,
          body: `${greeting}\n\nI am reaching out to share information about Nexora CRM and how it helps sales teams organize customer relationships${company}. Please let me know if you would like an overview.\n\n${closing}`,
        };
      case EmailTemplateType.MEETING_REQUEST:
        return {
          subject: `A short conversation${facts.company ? ` about ${facts.company}` : ''}`,
          body: `${greeting}\n\nWould you be open to a short conversation about how Nexora CRM could support your team${company}? I am happy to work around your schedule.\n\n${closing}`,
        };
      case EmailTemplateType.INTRODUCTION:
      case EmailTemplateType.CUSTOM:
      default:
        return {
          subject: `Introducing Nexora CRM${facts.company ? ` for ${facts.company}` : ''}`,
          body: `${greeting}\n\nI wanted to introduce Nexora CRM, a platform for keeping customer relationships and sales workflows organized${company}. Please let me know if you would like to learn more.\n\n${closing}`,
        };
    }
  }

  /** Reject outputs that assert personal facts or numbers not supplied by CRM data. */
  private isGrounded(text: string): boolean {
    if (/\d/.test(text)) return false;
    return !UNSUPPORTED_CLAIM_PATTERNS.some((pattern) => pattern.test(text));
  }

  async generate(
    facts: RecipientFacts,
    type: EmailTemplateType,
    tone: EmailTone,
    hint?: string,
  ): Promise<GeneratedDraft> {
    const fallback = this.groundedFallback(facts, type, tone);
    const factLines = this.factLines(facts);

    if (!this.aiClient.isConfigured()) {
      return {
        ...fallback,
        aiGenerated: false,
        configured: false,
        factsUsed: factLines,
        message:
          'AI provider is not configured. This editable draft was built only from CRM fields; set OPENAI_API_KEY on the server to enable AI wording.',
      };
    }

    const prompt = [
      `Write a ${TONE_INSTRUCTION[tone]} email.`,
      `Purpose: ${TYPE_INSTRUCTION[type]}.`,
      'Use only the CRM facts below. Do not invent names, events, dates, numbers, prices, meetings, or opinions.',
      'Do not mention that facts are missing. Do not include a greeting signature name.',
      'Return JSON only with exactly two string keys: "subject" and "body".',
      `CRM facts:\n${factLines.join('\n')}`,
      hint ? `User hint (only use if it does not add new customer facts): ${hint}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    try {
      const response = await this.aiClient.complete(prompt, {
        system:
          'You write CRM outreach drafts. You may only use facts explicitly provided in the request. Never invent customer information, dates, numbers, past conversations, or commitments. If a useful fact is absent, omit it without comment.',
        json: true,
        temperature: 0.2,
        maxTokens: 700,
      });
      const parsed = this.aiClient.parseJsonObject(response);
      const subject = typeof parsed.subject === 'string' ? parsed.subject.trim() : '';
      const body = typeof parsed.body === 'string' ? parsed.body.trim() : '';
      if (subject && body && this.isGrounded(`${subject}\n${body}`)) {
        return {
          subject,
          body,
          aiGenerated: true,
          configured: true,
          factsUsed: factLines,
          message: 'Draft generated from CRM facts. Review it before sending.',
        };
      }
      return {
        ...fallback,
        aiGenerated: false,
        configured: true,
        factsUsed: factLines,
        message:
          'AI output could not be verified as grounded in CRM facts, so a deterministic CRM-only draft was used instead.',
      };
    } catch {
      return {
        ...fallback,
        aiGenerated: false,
        configured: true,
        factsUsed: factLines,
        message:
          'AI provider was unavailable. A deterministic CRM-only draft was used instead; nothing was sent.',
      };
    }
  }
}
