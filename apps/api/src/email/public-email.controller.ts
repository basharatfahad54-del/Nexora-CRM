import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { EmailService } from './email.service';
import { EmailWebhookService } from './email-webhook.service';

const escapeHtml = (value: string): string =>
  value.replace(/[&<>"']/g, (char) => {
    const map: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return map[char] ?? char;
  });

@ApiTags('email-public')
@Controller('email')
export class PublicEmailController {
  constructor(
    private readonly email: EmailService,
    private readonly webhook: EmailWebhookService,
  ) {}

  @Get('unsubscribe')
  async unsubscribe(@Query('token') token: string) {
    const email = await this.email.unsubscribeByToken(token);
    return {
      success: true,
      html: `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Unsubscribed</title></head><body style="font-family:Inter,Arial,sans-serif;background:#07090d;color:#e8f0fa;padding:40px"><main style="max-width:560px;margin:0 auto;background:#101722;border:1px solid #243044;border-radius:12px;padding:24px"><h1 style="font-size:20px;margin:0 0 12px">You are unsubscribed</h1><p style="color:#9aaabd;font-size:14px">${escapeHtml(email)} will no longer receive marketing emails from Nexora CRM. You can update consent later from your CRM record.</p></main></body></html>`,
    };
  }

  @Post('webhooks/resend')
  @HttpCode(200)
  async resendWebhook(
    @Req() req: Request & { rawBody?: Buffer },
    @Body() payload: Record<string, unknown>,
  ) {
    this.webhook.verify(req);
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      throw new BadRequestException('Invalid webhook payload');
    }
    return this.webhook.handle(payload);
  }
}
