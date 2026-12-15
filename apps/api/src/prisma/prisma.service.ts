import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  async onModuleInit() {
    try {
      await this.$connect();
      this.logger.log('PostgreSQL connected');
    } catch (error) {
      this.logger.error('PostgreSQL connection failed. Check DATABASE_URL and database availability.');
      // Keep API alive for health checks and non-DB routes; DB-backed calls will fail explicitly.
    }
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
