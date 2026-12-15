import {
  Body,
  Controller,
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
import { LeadsService } from './leads.service';
import { LeadQueryDto } from './dto/lead-query.dto';
import { CreateLeadDto } from './dto/create-lead.dto';
import { UpdateLeadDto } from './dto/update-lead.dto';

@ApiTags('leads')
@ApiCookieAuth('nexora_access')
@Controller('leads')
@UseGuards(JwtAuthGuard)
export class LeadsController {
  constructor(private readonly leads: LeadsService) {}

  @Get()
  async findAll(@CurrentUser() user: AuthUser, @Query() query: LeadQueryDto) {
    const result = await this.leads.findAll(user, query);
    return { success: true, ...result };
  }

  @Post()
  async create(@CurrentUser() user: AuthUser, @Body() dto: CreateLeadDto) {
    return { success: true, data: await this.leads.create(user, dto) };
  }

  @Get(':id')
  async findOne(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    return { success: true, data: await this.leads.findOne(user, id) };
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: UpdateLeadDto,
  ) {
    return { success: true, data: await this.leads.update(user, id, dto) };
  }

  @Post(':id/archive')
  @HttpCode(200)
  async archive(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    return { success: true, data: await this.leads.archive(user, id) };
  }

  @Post(':id/restore')
  @HttpCode(200)
  async restore(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    return { success: true, data: await this.leads.restore(user, id) };
  }
}
