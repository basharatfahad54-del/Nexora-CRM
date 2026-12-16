import {
  IsEnum,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  IsUUID,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ImportResolution, ImportTarget } from '@prisma/client';

export class UpdateMappingDto {
  @IsEnum(ImportTarget)
  target!: ImportTarget;

  @IsObject()
  mapping!: Record<string, string>;
}

export class ExecuteImportDto {
  @IsOptional()
  @IsEnum(ImportTarget)
  target?: ImportTarget;

  /** Row id -> resolution. Rows not listed keep their staged resolution. */
  @IsOptional()
  @IsObject()
  resolutions?: Record<string, ImportResolution>;
}

export class ImportQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(200)
  pageSize = 20;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  status?: string;
}

export class RowQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(200)
  pageSize = 50;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  status?: string;
}

export class ImportIdDto {
  @IsUUID('4')
  id!: string;
}
