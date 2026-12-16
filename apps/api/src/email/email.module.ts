import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AiModule } from '../ai/ai.module';
import { PrismaModule } from '../prisma/prisma.module';
import { EmailController } from './email.controller';
import { PublicEmailController } from './public-email.controller';
import { EmailService } from './email.service';
import { EmailProviderService } from './email-provider.service';
import { EmailGenerationService } from './email-generation.service';
import { EmailQueueService } from './email-queue.service';
import { EmailWebhookService } from './email-webhook.service';

@Module({
  imports: [ConfigModule, PrismaModule, AiModule],
  controllers: [EmailController, PublicEmailController],
  providers: [
    EmailService,
    EmailProviderService,
    EmailGenerationService,
    EmailQueueService,
    EmailWebhookService,
  ],
  exports: [EmailService, EmailQueueService],
})
export class EmailModule {}
