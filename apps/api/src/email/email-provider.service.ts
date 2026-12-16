import {
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface OutboundEmail {
  to: string;
  subject: string;
  text: string;
  dedupeKey: string;
}

@Injectable()
export class EmailProviderService {
  constructor(private readonly config: ConfigService) {}

  name(): string {
    return (this.config.get<string>('EMAIL_PROVIDER', 'resend') || 'resend').toLowerCase();
  }

  private apiKey(): string | undefined {
    const provider = this.name();
    const key =
      provider === 'sendgrid'
        ? this.config.get<string>('SENDGRID_API_KEY')
        : this.config.get<string>('RESEND_API_KEY');
    const trimmed = key?.trim();
    if (!trimmed || trimmed.length < 10) return undefined;
    if (/your[-_]?key|replace|placeholder/i.test(trimmed)) return undefined;
    return trimmed;
  }

  fromAddress(): string {
    const from = this.config.get<string>('EMAIL_FROM')?.trim();
    if (!from) {
      throw new ServiceUnavailableException(
        'EMAIL_FROM is not configured on the server. Set a verified sender address before sending.',
      );
    }
    return from;
  }

  status() {
    const provider = this.name();
    const supported = provider === 'resend' || provider === 'sendgrid';
    let fromConfigured = false;
    try {
      this.fromAddress();
      fromConfigured = true;
    } catch {
      fromConfigured = false;
    }
    return {
      provider: supported ? provider : 'unsupported',
      providerConfigured: Boolean(supported && this.apiKey()),
      fromConfigured,
      supportedProviders: ['resend', 'sendgrid'],
    };
  }

  isConfigured(): boolean {
    const info = this.status();
    return info.providerConfigured && info.fromConfigured;
  }

  private parseAddress(from: string): string {
    const match = from.match(/<([^>]+)>/);
    return (match ? match[1] : from).trim();
  }

  async send(email: OutboundEmail): Promise<{ providerId: string | null }> {
    if (!this.isConfigured()) {
      throw new ServiceUnavailableException(
        'Email provider is not configured. Set EMAIL_PROVIDER, RESEND_API_KEY or SENDGRID_API_KEY, and EMAIL_FROM on the server.',
      );
    }
    const provider = this.name();
    const key = this.apiKey()!;
    const controller = new AbortController();
    const timeout = setTimeout(
      () => controller.abort(),
      this.config.get<number>('EMAIL_PROVIDER_TIMEOUT_MS', 15_000),
    );

    try {
      if (provider === 'resend') {
        const response = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${key}`,
            'Content-Type': 'application/json',
            'Idempotency-Key': email.dedupeKey,
          },
          body: JSON.stringify({
            from: this.fromAddress(),
            to: [email.to],
            subject: email.subject,
            text: email.text,
          }),
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new BadRequestException('Email provider rejected the message. Check sender verification and recipient address.');
        }
        const payload = (await response.json().catch(() => ({}))) as { id?: string };
        return { providerId: payload.id ?? null };
      }

      const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${key}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          personalizations: [{ to: [{ email: email.to }] }],
          from: { email: this.parseAddress(this.fromAddress()) },
          subject: email.subject,
          content: [{ type: 'text/plain', value: email.text }],
        }),
        signal: controller.signal,
      });
      if (!response.ok && response.status !== 202) {
        throw new BadRequestException('Email provider rejected the message. Check sender verification and recipient address.');
      }
      return { providerId: response.headers.get('x-message-id') ?? null };
    } finally {
      clearTimeout(timeout);
    }
  }
}
