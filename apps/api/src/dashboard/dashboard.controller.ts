import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../common/current-user.decorator';
import { AuthUser } from '../common/interfaces/auth-user';
import { DashboardService } from './dashboard.service';
import { DashboardQueryDto } from './dto/dashboard-query.dto';

@ApiTags('dashboard')
@ApiCookieAuth('nexora_access')
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get('public-preview')
  async publicPreview() {
    return { success: true, data: await this.dashboard.publicPreview() };
  }

  @Get('summary')
  @UseGuards(JwtAuthGuard)
  async summary(@CurrentUser() user: AuthUser, @Query() query: DashboardQueryDto) {
    return { success: true, data: await this.dashboard.summary(user, query) };
  }

  @Get('pipeline')
  @UseGuards(JwtAuthGuard)
  async pipeline(@CurrentUser() user: AuthUser) {
    return { success: true, data: await this.dashboard.pipeline(user) };
  }

  @Get('tasks')
  @UseGuards(JwtAuthGuard)
  async tasks(@CurrentUser() user: AuthUser) {
    return { success: true, data: await this.dashboard.tasks(user) };
  }
}
