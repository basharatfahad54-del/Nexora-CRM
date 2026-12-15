import { PrismaClient, Role, LeadStatus, LeadPriority, LeadSource, DealStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('Admin@12345', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@nexora.local' },
    update: {},
    create: {
      name: 'Nexora Admin',
      email: 'admin@nexora.local',
      passwordHash,
      role: Role.ADMIN,
    },
  });

  const rep = await prisma.user.upsert({
    where: { email: 'rep@nexora.local' },
    update: {},
    create: {
      name: 'Sales Rep',
      email: 'rep@nexora.local',
      passwordHash: await bcrypt.hash('Rep@12345', 10),
      role: Role.SALES_REP,
    },
  });

  const pipeline = await prisma.pipeline.upsert({
    where: { id: '00000000-0000-0000-0000-000000000001' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000001',
      name: 'Default Sales Pipeline',
      isDefault: true,
      stages: {
        create: [
          { name: 'New Opportunity', position: 1 },
          { name: 'In Discussion', position: 2 },
          { name: 'Proposal', position: 3 },
          { name: 'Negotiation', position: 4 },
          { name: 'Won', position: 5, isWon: true },
          { name: 'Lost', position: 6, isLost: true },
        ],
      },
    },
    include: { stages: true },
  });

  const company = await prisma.company.create({
    data: { name: 'Acme Inc', industry: 'Software', ownerId: admin.id },
  });

  const contact = await prisma.contact.create({
    data: { firstName: 'Jane', lastName: 'Doe', email: 'jane@acme.example', companyId: company.id, ownerId: admin.id },
  });

  const lead = await prisma.lead.create({
    data: {
      name: 'Acme Website Lead',
      email: 'jane@acme.example',
      companyName: 'Acme Inc',
      companyId: company.id,
      source: LeadSource.WEBSITE,
      status: LeadStatus.NEW,
      priority: LeadPriority.HIGH,
      assignedToId: rep.id,
    },
  });

  const firstStage = pipeline.stages.find((s) => s.position === 1)!;
  await prisma.deal.create({
    data: {
      title: 'Acme Starter Deal',
      leadId: lead.id,
      companyId: company.id,
      contactId: contact.id,
      pipelineId: pipeline.id,
      stageId: firstStage.id,
      amount: 5000,
      currencyCode: 'USD',
      ownerId: rep.id,
      status: DealStatus.OPEN,
      stageHistory: { create: { toStageId: firstStage.id, changedById: admin.id, note: 'Deal created' } },
    },
  });

  console.log({ admin: admin.email, rep: rep.email, pipeline: pipeline.name });
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(async () => { await prisma.$disconnect(); });
