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
import { DealsService } from './deals.service';
import { DealQueryDto } from './dto/deal-query.dto';
import { CreateDealDto } from './dto/create-deal.dto';
import { UpdateDealDto } from './dto/update-deal.dto';

@ApiTags('deals')
@ApiCookieAuth('nexora_access')
@Controller('deals')
@UseGuards(JwtAuthGuard)
export class DealsController {
  constructor(private readonly deals: DealsService) {}

  @Get()
  async findAll(@CurrentUser() user: AuthUser, @Query() query: DealQueryDto) {
    const result = await this.deals.findAll(user, query);
    return { success: true, ...result };
  }

  @Post()
  async create(@CurrentUser() user: AuthUser, @Body() dto: CreateDealDto) {
    return { success: true, data: await this.deals.create(user, dto) };
  }

  @Get(':id')
  async findOne(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    return { success: true, data: await this.deals.findOne(user, id) };
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: UpdateDealDto,
  ) {
    return { success: true, data: await this.deals.update(user, id, dto) };
  }

  @Post(':id/archive')
  @HttpCode(200)
  async archive(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    return { success: true, data: await this.deals.archive(user, id) };
  }

  @Post(':id/restore')
  @HttpCode(200)
  async restore(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    return { success: true, data: await this.deals.restore(user, id) };
  }

  @Patch(':id/stage')
  @HttpCode(200)
  async changeStage(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body('stageId') stageId: string,
    @Body('note') note?: string,
  ) {
    return { success: true, data: await this.deals.changeStage(user, id, stageId, note) };
  }
}
