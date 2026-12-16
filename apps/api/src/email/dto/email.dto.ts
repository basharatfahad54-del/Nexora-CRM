import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEmail,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  EmailTone,
  EmailTemplateType,
  SuppressionReason,
} from '@prisma/client';

export class GenerateEmailDto {
  @IsEnum(['LEAD', 'CONTACT'])
  recipientType!: 'LEAD' | 'CONTACT';

  @IsUUID('4')
  recipientId!: string;

  @IsEnum(EmailTemplateType)
  templateType!: EmailTemplateType;

  @IsEnum(EmailTone)
  tone!: EmailTone;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  hint?: string;
}

export class SendEmailDto {
  @IsEnum(['LEAD', 'CONTACT'])
  recipientType!: 'LEAD' | 'CONTACT';

  @IsUUID('4')
  recipientId!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(255)
  subject!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(20000)
  body!: string;

  /** Explicit user approval: the request must include confirm: true. */
  @IsIn([true])
  confirm!: true;
}

export class CreateCampaignDto {
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  name!: string;

  @IsEnum(['LEAD', 'CONTACT'])
  recipientType!: 'LEAD' | 'CONTACT';

  @IsArray()
  @IsUUID('4', { each: true })
  @ArrayMinSize(1)
  @ArrayMaxSize(1000)
  recipientIds!: string[];

  @IsOptional()
  @IsUUID('4')
  templateId?: string;

  @IsOptional()
  @IsEnum(EmailTemplateType)
  templateType?: EmailTemplateType;

  @IsEnum(EmailTone)
  tone!: EmailTone;

  @IsString()
  @MinLength(2)
  @MaxLength(255)
  subject!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(20000)
  body!: string;

  @IsOptional()
  @IsString()
  scheduledAt?: string;
}

export class UpdateCampaignDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  name?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(255)
  subject?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(20000)
  body?: string;

  @IsOptional()
  @IsEnum(EmailTone)
  tone?: EmailTone;
}

export class CampaignQueryDto {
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

export class MessageQueryDto {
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
  @IsUUID('4')
  campaignId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  status?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  search?: string;
}

export class CreateTemplateDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name!: string;

  @IsEnum(EmailTemplateType)
  type!: EmailTemplateType;

  @IsEnum(EmailTone)
  tone!: EmailTone;

  @IsString()
  @MinLength(2)
  @MaxLength(255)
  subject!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(20000)
  body!: string;

  @IsOptional()
  @IsString()
  @MaxLength(400)
  description?: string;
}

export class UpdateTemplateDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name?: string;

  @IsOptional()
  @IsEnum(EmailTemplateType)
  type?: EmailTemplateType;

  @IsOptional()
  @IsEnum(EmailTone)
  tone?: EmailTone;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(255)
  subject?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(20000)
  body?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class SetConsentDto {
  @IsEnum(['LEAD', 'CONTACT'])
  recipientType!: 'LEAD' | 'CONTACT';

  @IsUUID('4')
  recipientId!: string;

  @IsBoolean()
  consent!: boolean;
}

export class AddSuppressionDto {
  @IsEmail()
  email!: string;

  @IsOptional()
  @IsEnum(SuppressionReason)
  reason?: SuppressionReason;
}
