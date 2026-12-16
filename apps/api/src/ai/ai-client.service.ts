import { BadRequestException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface AiCompletionOptions {
  system?: string;
  json?: boolean;
  temperature?: number;
  timeoutMs?: number;
  maxTokens?: number;
}

/**
 * Single server-side OpenAI client. Provider keys are read from ConfigService
 * and never exposed to controllers or the browser.
 */
@Injectable()
export class AiClientService {
  private static readonly PLACEHOLDERS = [
    'sk-your',
    'replace-with',
    'your-',
    'placeholder',
  ];

  constructor(private readonly config: ConfigService) {}

  isConfigured(): boolean {
    const key = this.config.get<string>('OPENAI_API_KEY')?.trim();
    if (!key || key.length < 20) return false;
    return !AiClientService.PLACEHOLDERS.some((p) => key.toLowerCase().includes(p));
  }

  async complete(prompt: string, options: AiCompletionOptions = {}): Promise<string> {
    if (!this.isConfigured()) {
      throw new ServiceUnavailableException('AI provider is not configured');
    }
    const apiKey = this.config.get<string>('OPENAI_API_KEY')!.trim();
    const controller = new AbortController();
    const timeout = setTimeout(
      () => controller.abort(),
      options.timeoutMs ?? this.config.get<number>('OPENAI_TIMEOUT_MS', 20_000),
    );
    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: this.config.get<string>('OPENAI_MODEL', 'gpt-4o-mini'),
          temperature: options.temperature ?? 0.2,
          max_tokens:
            options.maxTokens ?? this.config.get<number>('OPENAI_MAX_OUTPUT_TOKENS', 800),
          ...(options.json ? { response_format: { type: 'json_object' } } : {}),
          messages: [
            {
              role: 'system',
              content:
                options.system ??
                'You assist a CRM workspace. Use only the facts supplied by the user. Never invent customer information, credentials, dates, prices, or commitments. If a fact is missing, omit it. Keep output concise.',
            },
            { role: 'user', content: prompt },
          ],
        }),
        signal: controller.signal,
      });
      if (!response.ok) {
        throw new BadRequestException('AI provider request failed');
      }
      const payload = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const content = payload.choices?.[0]?.message?.content?.trim();
      if (!content) throw new BadRequestException('AI provider returned an empty response');
      return content;
    } finally {
      clearTimeout(timeout);
    }
  }

  /** Parse a JSON object from an AI response, tolerating Markdown code fences. */
  parseJsonObject(content: string): Record<string, unknown> {
    const cleaned = content
      .replace(/^```(?:json)?/i, '')
      .replace(/```$/, '')
      .trim();
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start < 0 || end <= start) return {};
    try {
      const parsed = JSON.parse(cleaned.slice(start, end + 1));
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : {};
    } catch {
      return {};
    }
  }
}
