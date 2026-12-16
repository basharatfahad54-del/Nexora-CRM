import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../common/current-user.decorator';
import { AuthUser } from '../common/interfaces/auth-user';
import { EmailService } from './email.service';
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

@ApiTags('email')
@ApiCookieAuth('nexora_access')
@Controller('email')
@UseGuards(JwtAuthGuard)
export class EmailController {
  constructor(private readonly email: EmailService) {}

  @Get('status')
  status() {
    return { success: true, data: this.email.status() };
  }

  @Get('recipients')
  async recipients(
    @CurrentUser() user: AuthUser,
    @Query('type') type = 'LEAD',
    @Query('search') search?: string,
  ) {
    if (type !== 'LEAD' && type !== 'CONTACT') {
      throw new BadRequestException('type must be LEAD or CONTACT');
    }
    return { success: true, data: await this.email.listRecipients(user, type, search) };
  }

  @Post('generate')
  @HttpCode(200)
  async generate(@CurrentUser() user: AuthUser, @Body() dto: GenerateEmailDto) {
    return { success: true, data: await this.email.generateEmail(user, dto) };
  }

  @Post('send')
  @HttpCode(200)
  async send(@CurrentUser() user: AuthUser, @Body() dto: SendEmailDto) {
    return { success: true, ...(await this.email.sendOne(user, dto)) };
  }

  @Get('campaigns')
  async campaigns(@CurrentUser() user: AuthUser, @Query() query: CampaignQueryDto) {
    return { success: true, ...(await this.email.listCampaigns(user, query)) };
  }

  @Post('campaigns')
  async createCampaign(@CurrentUser() user: AuthUser, @Body() dto: CreateCampaignDto) {
    return { success: true, data: await this.email.createCampaign(user, dto) };
  }

  @Get('campaigns/:id')
  async campaign(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    return { success: true, data: await this.email.getCampaign(user, id) };
  }

  @Get('campaigns/:id/preview')
  async preview(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    return { success: true, data: await this.email.previewCampaign(user, id) };
  }

  @Patch('campaigns/:id')
  async updateCampaign(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: UpdateCampaignDto,
  ) {
    return { success: true, data: await this.email.updateCampaign(user, id, dto) };
  }

  @Post('campaigns/:id/approve')
  @HttpCode(200)
  async approve(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    return { success: true, data: await this.email.approveCampaign(user, id) };
  }

  @Post('campaigns/:id/send')
  @HttpCode(200)
  async sendCampaign(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    return { success: true, data: await this.email.sendCampaign(user, id) };
  }

  @Post('campaigns/:id/cancel')
  @HttpCode(200)
  async cancel(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    return { success: true, data: await this.email.cancelCampaign(user, id) };
  }

  @Get('messages')
  async messages(@CurrentUser() user: AuthUser, @Query() query: MessageQueryDto) {
    return { success: true, ...(await this.email.listMessages(user, query)) };
  }

  @Post('messages/:id/retry')
  @HttpCode(200)
  async retry(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    return { success: true, data: await this.email.retryMessage(user, id) };
  }

  @Get('templates')
  async templates(@CurrentUser() user: AuthUser) {
    return { success: true, data: await this.email.listTemplates(user) };
  }

  @Post('templates')
  async createTemplate(@CurrentUser() user: AuthUser, @Body() dto: CreateTemplateDto) {
    return { success: true, data: await this.email.createTemplate(user, dto) };
  }

  @Patch('templates/:id')
  async updateTemplate(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: UpdateTemplateDto,
  ) {
    return { success: true, data: await this.email.updateTemplate(user, id, dto) };
  }

  @Post('consent')
  @HttpCode(200)
  async consent(@CurrentUser() user: AuthUser, @Body() dto: SetConsentDto) {
    return { success: true, data: await this.email.setConsent(user, dto) };
  }

  @Get('suppressions')
  async suppressions() {
    return { success: true, data: await this.email.listSuppressions() };
  }

  @Post('suppressions')
  async addSuppression(@CurrentUser() user: AuthUser, @Body() dto: AddSuppressionDto) {
    return { success: true, data: await this.email.addSuppression(user, dto) };
  }

  @Delete('suppressions/:email')
  async removeSuppression(
    @CurrentUser() user: AuthUser,
    @Param('email') email: string,
  ) {
    return { success: true, data: await this.email.removeSuppression(user, email) };
  }
}
