import { Transform, Type } from 'class-transformer';
import { IsIn, IsOptional, IsBoolean } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';

export class LeadQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsIn(['name', 'source', 'status', 'priority', 'createdAt', 'updatedAt'])
  archived?: boolean;
}
