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
@UseGuards(JwtAuthGuard)
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get('summary')
  async summary(@CurrentUser() user: AuthUser, @Query() query: DashboardQueryDto) {
    return { success: true, data: await this.dashboard.summary(user, query) };
  }

  @Get('pipeline')
  async pipeline(@CurrentUser() user: AuthUser) {
    return { success: true, data: await this.dashboard.pipeline(user) };
  }

  @Get('tasks')
  async tasks(@CurrentUser() user: AuthUser) {
    return { success: true, data: await this.dashboard.tasks(user) };
  }
}
