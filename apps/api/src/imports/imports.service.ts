import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ImportJobStatus, ImportResolution, ImportRowStatus, ImportTarget, Prisma } from '@prisma/client';
import { ConfigService } from '@nestjs/config';
import { AuthUser } from '../common/interfaces/auth-user';
import { paginated } from '../common/scope';
import { PrismaService } from '../prisma/prisma.service';
import { AiClientService } from '../ai/ai-client.service';
import {
  aiMappingPrompt,
  normalizeRow,
  parseFile,
  sanitizeMapping,
  suggestMapping,
  validateRecord,
  ImportTargetType,
  MappableField,
  NormalizedRecord,
} from './import-parser';
import { ExecuteImportDto, ImportQueryDto, RowQueryDto, UpdateMappingDto } from './dto/imports.dto';

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const MAX_ROWS = 5000;
const SYNC_THRESHOLD = 100;

type UploadedFileLike = {
  originalname: string;
  buffer: Buffer;
  size: number;
  mimetype?: string;
};

type ExistingMap = Record<string, string>;

@Injectable()
export class ImportsService {
  private readonly logger = new Logger(ImportsService.name);
  private readonly queue: Array<{ userId: string; jobId: string }> = [];
  private queueRunning = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly aiClient: AiClientService,
  ) {}

  private canManage(user: AuthUser): boolean {
    return user.role === 'ADMIN' || user.role === 'SALES_MANAGER';
  }

  private async getJob(user: AuthUser, id: string) {
    const job = await this.prisma.importJob.findUnique({ where: { id } });
    if (!job) throw new NotFoundException('Import job not found');
    if (!this.canManage(user) && job.createdById !== user.id) {
      throw new ForbiddenException('Import job not accessible');
    }
    return job;
  }

  async upload(user: AuthUser, file: UploadedFileLike | undefined, requestedTarget?: ImportTarget) {
    if (!file?.buffer?.length) throw new BadRequestException('No file was uploaded');
    if (file.size > MAX_FILE_BYTES) throw new BadRequestException('File is too large. Maximum size is 10 MB.');
    const target = (requestedTarget ?? ImportTarget.LEAD) as ImportTargetType;

    let parsed: ReturnType<typeof parseFile>;
    try {
      parsed = parseFile(file.buffer, file.originalname);
    } catch (error) {
      throw new BadRequestException(
        error instanceof Error ? error.message : 'The uploaded file could not be parsed',
      );
    }
    if (!parsed.headers.length) throw new BadRequestException('No columns were found in the file.');
    if (!parsed.rows.length) throw new BadRequestException('The file contains no data rows.');
    if (parsed.rows.length > MAX_ROWS) {
      throw new BadRequestException(`Too many rows. Maximum supported per import is ${MAX_ROWS}.`);
    }

    let mapping = suggestMapping(parsed.headers);
    let aiSuggested = false;
    if (this.aiClient.isConfigured()) {
      try {
        const response = await this.aiClient.complete(
          aiMappingPrompt(parsed.headers, parsed.rows),
          { json: true, temperature: 0, maxTokens: 600 },
        );
        const aiMapping = this.aiClient.parseJsonObject(response);
        const sanitized = sanitizeMapping(aiMapping, parsed.headers);
        if (Object.values(sanitized).some((v) => v !== '__IGNORE__')) {
          mapping = sanitized;
          aiSuggested = true;
        }
      } catch (error) {
        this.logger.warn('AI column mapping unavailable; using deterministic detection.');
      }
    }

    const job = await this.prisma.importJob.create({
      data: {
        fileName: file.originalname.slice(0, 255),
        fileType: file.originalname.split('.').pop()?.toLowerCase() ?? 'csv',
        fileSize: file.size,
        status: ImportJobStatus.PENDING,
        mapping: mapping as unknown as Prisma.InputJsonValue,
        columnNames: parsed.headers as unknown as Prisma.InputJsonValue,
        aiSuggested,
        totalRows: parsed.rows.length,
        createdById: user.id,
      },
    });

    await this.stageRows(job.id, parsed.rows, mapping, target);
    return this.findOne(user, job.id, { page: 1, pageSize: 20 });
  }

  private async findExisting(target: ImportTargetType, rows: NormalizedRecord[]) {
    const emails = Array.from(
      new Set(rows.map((r) => r.email?.toLowerCase()).filter((v): v is string => Boolean(v))),
    );
    const names = Array.from(
      new Set(rows.map((r) => (target === 'COMPANY' ? r.name : r.name)).filter((v): v is string => Boolean(v))),
    );
    const existing: ExistingMap = {};
    if (target === 'LEAD') {
      const found = await this.prisma.lead.findMany({
        where: {
          archivedAt: null,
          OR: [
            ...(emails.length ? [{ email: { in: emails, mode: 'insensitive' as const } }] : []),
            ...(names.length ? [{ name: { in: names, mode: 'insensitive' as const } }] : []),
          ],
        },
        select: { id: true, email: true, name: true },
      });
      for (const item of found) {
        if (item.email) existing[`email:${item.email.toLowerCase()}`] = item.id;
        existing[`name:${item.name.toLowerCase()}`] = item.id;
      }
    } else if (target === 'CONTACT') {
      const found = await this.prisma.contact.findMany({
        where: {
          archivedAt: null,
          ...(emails.length ? { email: { in: emails, mode: 'insensitive' as const } } : {}),
        },
        select: { id: true, email: true },
      });
      for (const item of found) {
        if (item.email) existing[`email:${item.email.toLowerCase()}`] = item.id;
      }
    } else {
      const found = await this.prisma.company.findMany({
        where: {
          archivedAt: null,
          ...(names.length ? { name: { in: names, mode: 'insensitive' as const } } : {}),
        },
        select: { id: true, name: true },
      });
      for (const item of found) existing[`name:${item.name.toLowerCase()}`] = item.id;
    }
    return existing;
  }

  private findDuplicateKey(record: NormalizedRecord, target: ImportTargetType): string | undefined {
    if (target === 'COMPANY') {
      return record.name ? `name:${record.name.toLowerCase()}` : undefined;
    }
    if (target === 'CONTACT') {
      return record.email ? `email:${record.email.toLowerCase()}` : undefined;
    }
    if (record.email) return `email:${record.email.toLowerCase()}`;
    if (record.name) return `name:${record.name.toLowerCase()}`;
    return undefined;
  }

  private async stageRows(
    jobId: string,
    rows: Record<string, string>[],
    mapping: Record<string, MappableField | '__IGNORE__'>,
    target: ImportTargetType,
  ) {
    const existing = await this.findExisting(target, rows.map((r) => normalizeRow(r, mapping, target)));
    const seen = new Set<string>();
    const data: Prisma.ImportRowCreateManyInput[] = [];

    rows.forEach((row, index) => {
      const normalized = normalizeRow(row, mapping, target);
      const key = this.findDuplicateKey(normalized, target);
      const duplicateInFile = Boolean(key && seen.has(key));
      if (key) seen.add(key);
      const duplicateOfId = key && !duplicateInFile ? existing[key] : undefined;
      const errors = validateRecord(normalized, target, duplicateInFile);
      const status = duplicateOfId
        ? ImportRowStatus.DUPLICATE
        : errors.length
          ? ImportRowStatus.INVALID
          : ImportRowStatus.VALID;
      data.push({
        importJobId: jobId,
        rowNumber: index + 1,
        rawData: row as unknown as Prisma.InputJsonValue,
        normalizedData: normalized as unknown as Prisma.InputJsonValue,
        status,
        errors: errors as unknown as Prisma.InputJsonValue,
        resolution: duplicateOfId
          ? ImportResolution.UPDATE
          : errors.length
            ? ImportResolution.SKIP
            : ImportResolution.CREATE,
        target: target as ImportTarget,
        duplicateOfId: duplicateOfId ?? null,
      });
    });

    await this.prisma.importRow.createMany({ data });
  }

  async findAll(user: AuthUser, query: ImportQueryDto) {
    const where: Prisma.ImportJobWhereInput = {
      ...(this.canManage(user) ? {} : { createdById: user.id }),
      ...(query.status ? { status: query.status as ImportJobStatus } : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.importJob.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: ((query.page ?? 1) - 1) * (query.pageSize ?? 20),
        take: query.pageSize ?? 20,
        include: { createdBy: { select: { id: true, name: true, email: true } } },
      }),
      this.prisma.importJob.count({ where }),
    ]);
    return paginated(items, total, query.page ?? 1, query.pageSize ?? 20);
  }

  async findOne(user: AuthUser, id: string, query: RowQueryDto) {
    const job = await this.getJob(user, id);
    const where: Prisma.ImportRowWhereInput = {
      importJobId: id,
      ...(query.status ? { status: query.status as ImportRowStatus } : {}),
    };
    const [rows, total, counts] = await Promise.all([
      this.prisma.importRow.findMany({
        where,
        orderBy: { rowNumber: 'asc' },
        skip: ((query.page ?? 1) - 1) * (query.pageSize ?? 50),
        take: query.pageSize ?? 50,
      }),
      this.prisma.importRow.count({ where }),
      this.prisma.importRow.groupBy({
        by: ['status'],
        where: { importJobId: id },
        _count: { _all: true },
      }),
    ]);
    const summary = {
      total: job.totalRows,
      valid: 0,
      invalid: 0,
      duplicate: 0,
      imported: 0,
      skipped: 0,
      failed: 0,
    };
    for (const c of counts) summary[c.status.toLowerCase() as keyof typeof summary] = c._count._all;
    return {
      job,
      mapping: (job.mapping ?? {}) as Record<string, string>,
      columns: (job.columnNames ?? []) as string[],
      summary,
      rows: paginated(rows, total, query.page ?? 1, query.pageSize ?? 50),
    };
  }

  async updateMapping(user: AuthUser, id: string, dto: UpdateMappingDto) {
    const job = await this.getJob(user, id);
    if (job.status === ImportJobStatus.PROCESSING) {
      throw new BadRequestException('Cannot change the mapping while the import is processing');
    }
    const columns = (job.columnNames ?? []) as string[];
    const mapping = sanitizeMapping(dto.mapping, columns);
    const rows = await this.prisma.importRow.findMany({
      where: { importJobId: id },
      orderBy: { rowNumber: 'asc' },
    });
    const rawRows = rows.map((r) => r.rawData as Record<string, string>);
    await this.prisma.$transaction(async (tx) => {
      await tx.importJob.update({
        where: { id },
        data: { mapping: mapping as unknown as Prisma.InputJsonValue },
      });
      await tx.importRow.deleteMany({ where: { importJobId: id } });
    });
    await this.stageRows(id, rawRows, mapping, dto.target as ImportTargetType);
    return this.findOne(user, id, { page: 1, pageSize: 20 });
  }

  async execute(user: AuthUser, id: string, dto: ExecuteImportDto) {
    const job = await this.getJob(user, id);
    if (job.status === ImportJobStatus.PROCESSING) {
      throw new BadRequestException('This import is already processing');
    }
    if (dto.resolutions) {
      for (const [rowId, resolution] of Object.entries(dto.resolutions)) {
        if (!Object.values(ImportResolution).includes(resolution)) continue;
        if (resolution === ImportResolution.UPDATE && !this.canManage(user)) {
          throw new ForbiddenException('Only admins and managers can update existing records during import');
        }
        const row = await this.prisma.importRow.findFirst({ where: { id: rowId, importJobId: id } });
        if (!row) throw new BadRequestException(`Unknown import row: ${rowId}`);
        if (row.status === ImportRowStatus.INVALID && resolution !== ImportResolution.SKIP) {
          throw new BadRequestException(`Invalid row ${row.rowNumber} cannot be imported`);
        }
        await this.prisma.importRow.update({ where: { id: rowId }, data: { resolution } });
      }
    }
    // Sales representatives never overwrite existing records: duplicates default to SKIP for them.
    if (!this.canManage(user)) {
      await this.prisma.importRow.updateMany({
        where: { importJobId: id, resolution: ImportResolution.UPDATE },
        data: { resolution: ImportResolution.SKIP },
      });
    }
    if (job.totalRows > SYNC_THRESHOLD) {
      await this.prisma.importJob.update({
        where: { id },
        data: { status: ImportJobStatus.PROCESSING, startedAt: new Date(), error: null },
      });
      this.enqueue(user.id, id);
      return {
        success: true,
        data: { jobId: id, status: ImportJobStatus.PROCESSING, background: true },
      };
    }
    await this.processJob(user.id, id);
    return { success: true, data: { jobId: id, status: ImportJobStatus.COMPLETED, background: false } };
  }

  private enqueue(userId: string, jobId: string) {
    this.queue.push({ userId, jobId });
    if (this.queueRunning) return;
    this.queueRunning = true;
    setImmediate(() => void this.drainQueue());
  }

  private async drainQueue() {
    try {
      while (this.queue.length) {
        const item = this.queue.shift()!;
        try {
          await this.processJob(item.userId, item.jobId);
        } catch (error) {
          this.logger.error(`Background import ${item.jobId} failed: ${String(error)}`);
          await this.prisma.importJob.update({
            where: { id: item.jobId },
            data: {
              status: ImportJobStatus.FAILED,
              error: 'Import processing failed. Review staged rows and try again.',
              completedAt: new Date(),
            },
          });
        }
      }
    } finally {
      this.queueRunning = false;
    }
  }

  /** Processes every approved row. Exposed for the background queue and unit tests. */
  async processJob(userId: string, jobId: string) {
    const job = await this.prisma.importJob.findUnique({ where: { id: jobId } });
    if (!job) throw new NotFoundException('Import job not found');
    await this.prisma.importJob.update({
      where: { id: jobId },
      data: { status: ImportJobStatus.PROCESSING, startedAt: job.startedAt ?? new Date() },
    });
    const rows = await this.prisma.importRow.findMany({
      where: { importJobId: jobId },
      orderBy: { rowNumber: 'asc' },
    });
    const counts = { imported: 0, failed: 0, skipped: 0 };

    for (const row of rows) {
      if (row.resolution === ImportResolution.SKIP || row.status === ImportRowStatus.INVALID) {
        await this.prisma.importRow.update({
          where: { id: row.id },
          data: { status: ImportRowStatus.SKIPPED },
        });
        counts.skipped += 1;
        continue;
      }
      try {
        const entityId = await this.applyRow(userId, row.target, row.normalizedData, row.resolution, row.duplicateOfId);
        await this.prisma.importRow.update({
          where: { id: row.id },
          data: { status: ImportRowStatus.IMPORTED, entityId, failureReason: null },
        });
        counts.imported += 1;
      } catch (error) {
        await this.prisma.importRow.update({
          where: { id: row.id },
          data: {
            status: ImportRowStatus.FAILED,
            failureReason: error instanceof Error ? error.message.slice(0, 400) : 'Import failed',
          },
        });
        counts.failed += 1;
      }
    }

    await this.prisma.importJob.update({
      where: { id: jobId },
      data: {
        status: ImportJobStatus.COMPLETED,
        importedCount: counts.imported,
        failedCount: counts.failed,
        skippedCount: counts.skipped,
        completedAt: new Date(),
        error: null,
      },
    });
    await this.prisma.auditLog.create({
      data: {
        actorId: userId,
        action: 'import.completed',
        entityType: 'import_job',
        entityId: jobId,
        metadata: counts as unknown as Prisma.InputJsonValue,
      },
    });
    return counts;
  }

  private async resolveCompanyId(userId: string, name?: string): Promise<string | null> {
    if (!name) return null;
    const existing = await this.prisma.company.findFirst({
      where: { name: { equals: name.trim(), mode: 'insensitive' } },
      select: { id: true },
    });
    if (existing) return existing.id;
    const created = await this.prisma.company.create({
      data: { name: name.trim(), ownerId: userId },
      select: { id: true },
    });
    return created.id;
  }

  private async applyRow(
    userId: string,
    target: ImportTarget,
    normalized: unknown,
    resolution: ImportResolution,
    duplicateOfId: string | null,
  ): Promise<string> {
    const record = normalized as NormalizedRecord;
    if (target === ImportTarget.COMPANY) {
      if (resolution === ImportResolution.UPDATE && duplicateOfId) {
        return (
          await this.prisma.company.update({
            where: { id: duplicateOfId },
            data: {
              website: record.website || undefined,
              industry: record.industry || undefined,
              phone: record.phone || undefined,
              notes: record.notes || undefined,
            },
            select: { id: true },
          })
        ).id;
      }
      return (
        await this.prisma.company.create({
          data: {
            name: (record.name ?? '').trim(),
            website: record.website,
            industry: record.industry,
            phone: record.phone,
            notes: record.notes,
            ownerId: userId,
          },
          select: { id: true },
        })
      ).id;
    }

    const companyId = await this.resolveCompanyId(userId, record.company);
    if (target === ImportTarget.CONTACT) {
      const data = {
        firstName: (record.firstName ?? '').trim(),
        lastName: (record.lastName ?? '').trim(),
        email: record.email || null,
        phone: record.phone || null,
        jobTitle: record.jobTitle || null,
        companyId,
        notes: record.notes || null,
      };
      if (!data.firstName || !data.lastName) throw new Error('First and last name are required');
      if (resolution === ImportResolution.UPDATE && duplicateOfId) {
        return (await this.prisma.contact.update({ where: { id: duplicateOfId }, data, select: { id: true } })).id;
      }
      return (await this.prisma.contact.create({ data: { ...data, ownerId: userId }, select: { id: true } })).id;
    }

    const leadName = (record.name || [record.firstName, record.lastName].filter(Boolean).join(' ')).trim();
    if (!leadName) throw new Error('Lead name or email is required');
    const leadData = {
      name: leadName,
      email: record.email || null,
      phone: record.phone || null,
      companyName: record.company || null,
      companyId,
      source: record.source,
      status: record.status,
      priority: record.priority,
      notes: record.notes || null,
    };
    if (resolution === ImportResolution.UPDATE && duplicateOfId) {
      return (await this.prisma.lead.update({ where: { id: duplicateOfId }, data: leadData, select: { id: true } })).id;
    }
    return (
      await this.prisma.lead.create({
        data: { ...leadData, assignedToId: userId },
        select: { id: true },
      })
    ).id;
  }

  async errorReport(user: AuthUser, id: string) {
    await this.getJob(user, id);
    const rows = await this.prisma.importRow.findMany({
      where: {
        importJobId: id,
        OR: [
          { status: ImportRowStatus.INVALID },
          { status: ImportRowStatus.FAILED },
          { status: ImportRowStatus.SKIPPED },
        ],
      },
      orderBy: { rowNumber: 'asc' },
    });
    return rows.map((r) => ({
      rowNumber: r.rowNumber,
      status: r.status,
      errors: r.errors,
      failureReason: r.failureReason,
      rawData: r.rawData,
    }));
  }
}
