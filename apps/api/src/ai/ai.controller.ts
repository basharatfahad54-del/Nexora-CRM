import { Body, Controller, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../common/current-user.decorator';
import { AuthUser } from '../common/interfaces/auth-user';
import { AiService } from './ai.service';
import { AiEmailDraftDto } from './dto/ai-email-draft.dto';

@ApiTags('ai')
@ApiCookieAuth('nexora_access')
@Controller('ai')
@UseGuards(JwtAuthGuard)
export class AiController {
  constructor(private readonly ai: AiService) {}

  @Post('leads/:id/summary')
  async leadSummary(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    return { success: true, data: await this.ai.generateLeadSummary(user, id) };
  }

  @Post('leads/:id/email-draft')
  async emailDraft(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: AiEmailDraftDto,
  ) {
    return { success: true, data: await this.ai.generateEmailDraft(user, id, dto.hint) };
  }
}
