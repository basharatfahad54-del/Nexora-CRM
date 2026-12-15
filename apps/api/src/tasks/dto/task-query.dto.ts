import { Type, Transform } from 'class-transformer';
import { IsOptional, IsIn, IsBoolean, IsString } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';

export class TaskQueryDto extends PaginationQueryDto {
  declare sortBy?: string;

  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  archived?: boolean;
}