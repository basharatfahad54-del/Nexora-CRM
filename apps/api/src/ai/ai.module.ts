import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';
import { AiClientService } from './ai-client.service';

@Module({
  imports: [ConfigModule],
  controllers: [AiController],
  providers: [AiService, AiClientService],
  exports: [AiClientService],
})
export class AiModule {}
