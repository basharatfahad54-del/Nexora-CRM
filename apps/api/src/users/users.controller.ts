import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { CreateUserDto } from './dto/create-user.dto';
import { UsersService } from './users.service';

@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(private users: UsersService) {}

  @Post()
  @Roles('ADMIN')
  async create(@Body() dto: CreateUserDto) {
    return { success: true, data: await this.users.create(dto) };
  }

  @Get()
  @Roles('ADMIN', 'SALES_MANAGER')
  async findAll() {
    return { success: true, data: await this.users.findAll() };
  }

  @Patch(':id/status')
  @Roles('ADMIN')
  async setStatus(@Param('id') id: string, @Body() body: { isActive: boolean }) {
    return { success: true, data: await this.users.setActive(id, body.isActive) };
  }
}
