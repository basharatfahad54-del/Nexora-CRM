import { IsOptional, IsString, MaxLength } from 'class-validator';

export class AiEmailDraftDto {
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  hint?: string;
}
