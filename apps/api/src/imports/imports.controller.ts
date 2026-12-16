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
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBody, ApiConsumes, ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { ImportTarget } from '@prisma/client';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../common/current-user.decorator';
import { AuthUser } from '../common/interfaces/auth-user';
import { ImportsService } from './imports.service';
import { ExecuteImportDto, ImportQueryDto, RowQueryDto, UpdateMappingDto } from './dto/imports.dto';
import { IsEnum, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';

class UploadImportDto {
  @IsOptional()
  @IsEnum(ImportTarget)
  @Type(() => String)
  target?: ImportTarget;
}

@ApiTags('imports')
@ApiCookieAuth('nexora_access')
@Controller('imports')
@UseGuards(JwtAuthGuard)
export class ImportsController {
  constructor(private readonly imports: ImportsService) {}

  @Post('upload')
  @HttpCode(200)
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 10 * 1024 * 1024 } }))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
        target: { type: 'string', enum: Object.values(ImportTarget) },
      },
      required: ['file'],
    },
  })
  async upload(
    @CurrentUser() user: AuthUser,
    @UploadedFile() file: { originalname: string; buffer: Buffer; size: number; mimetype?: string },
    @Body() dto: UploadImportDto,
  ) {
    return { success: true, data: await this.imports.upload(user, file, dto?.target) };
  }

  @Get()
  async list(@CurrentUser() user: AuthUser, @Query() query: ImportQueryDto) {
    return { success: true, ...(await this.imports.findAll(user, query)) };
  }

  @Get(':id')
  async detail(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Query() query: RowQueryDto,
  ) {
    return { success: true, data: await this.imports.findOne(user, id, query) };
  }

  @Patch(':id/mapping')
  async updateMapping(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: UpdateMappingDto,
  ) {
    return { success: true, data: await this.imports.updateMapping(user, id, dto) };
  }

  @Post(':id/execute')
  @HttpCode(200)
  async execute(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: ExecuteImportDto,
  ) {
    return await this.imports.execute(user, id, dto ?? {});
  }

  @Get(':id/errors')
  async errors(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    return { success: true, data: await this.imports.errorReport(user, id) };
  }
}
