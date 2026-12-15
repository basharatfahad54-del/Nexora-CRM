import 'dotenv/config';
import {
  ActivityType,
  DealStatus,
  LeadPriority,
  LeadSource,
  LeadStatus,
  PrismaClient,
  Role,
  TaskStatus,
} from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();
const daysAgo = (days: number) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);
const daysFromNow = (days: number) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Demo seed data cannot be written in production.');
  }

  const admin = await prisma.user.upsert({
    where: { email: 'admin@nexora.local' },
    update: {},
    create: {
      name: 'Nexora Admin',
      email: 'admin@nexora.local',
      passwordHash: await bcrypt.hash('Admin@12345', 10),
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

  const companyRows = [
    {
      id: '00000000-0000-4000-8000-000000000101',
      name: 'Northstar Analytics',
      industry: 'Software',
      website: 'https://northstar.example',
    },
    {
      id: '00000000-0000-4000-8000-000000000102',
      name: 'Cascade Health Group',
      industry: 'Healthcare',
      website: 'https://cascade-health.example',
    },
    {
      id: '00000000-0000-4000-8000-000000000103',
      name: 'Lumen Cloud Systems',
      industry: 'Cloud Services',
      website: 'https://lumen-cloud.example',
    },
  ];

  await Promise.all(
    companyRows.map((company) =>
      prisma.company.upsert({
        where: { id: company.id },
        update: {},
        create: { ...company, ownerId: rep.id },
      }),
    ),
  );

  const contactRows = [
    { id: '00000000-0000-4000-8000-000000000201', firstName: 'Avery', lastName: 'Morgan', email: 'avery@northstar.example', jobTitle: 'VP of Operations', companyId: companyRows[0].id, days: 78 },
    { id: '00000000-0000-4000-8000-000000000202', firstName: 'Jordan', lastName: 'Lee', email: 'jordan@northstar.example', jobTitle: 'Sales Director', companyId: companyRows[0].id, days: 48 },
    { id: '00000000-0000-4000-8000-000000000203', firstName: 'Riley', lastName: 'Patel', email: 'riley@cascade-health.example', jobTitle: 'Procurement Lead', companyId: companyRows[1].id, days: 35 },
    { id: '00000000-0000-4000-8000-000000000204', firstName: 'Casey', lastName: 'Nguyen', email: 'casey@lumen-cloud.example', jobTitle: 'IT Manager', companyId: companyRows[2].id, days: 21 },
    { id: '00000000-0000-4000-8000-000000000205', firstName: 'Taylor', lastName: 'Brooks', email: 'taylor@cascade-health.example', jobTitle: 'Finance Director', companyId: companyRows[1].id, days: 9 },
  ];

  await Promise.all(
    contactRows.map((contact) =>
      prisma.contact.upsert({
        where: { id: contact.id },
        update: {},
        create: {
          id: contact.id,
          firstName: contact.firstName,
          lastName: contact.lastName,
          email: contact.email,
          jobTitle: contact.jobTitle,
          companyId: contact.companyId,
          ownerId: rep.id,
          createdAt: daysAgo(contact.days),
        },
      }),
    ),
  );

  const leadRows = [
    { id: '00000000-0000-4000-8000-000000000301', name: 'Northstar platform evaluation', email: 'avery@northstar.example', companyIndex: 0, contactIndex: 0, source: LeadSource.WEBSITE, status: LeadStatus.NEW, priority: LeadPriority.HIGH, days: 82 },
    { id: '00000000-0000-4000-8000-000000000302', name: 'Northstar analytics expansion', email: 'jordan@northstar.example', companyIndex: 0, contactIndex: 1, source: LeadSource.REFERRAL, status: LeadStatus.CONTACTED, priority: LeadPriority.MEDIUM, days: 61 },
    { id: '00000000-0000-4000-8000-000000000303', name: 'Cascade care operations', email: 'riley@cascade-health.example', companyIndex: 1, contactIndex: 2, source: LeadSource.CAMPAIGN, status: LeadStatus.QUALIFIED, priority: LeadPriority.HIGH, days: 44 },
    { id: '00000000-0000-4000-8000-000000000304', name: 'Lumen infrastructure review', email: 'casey@lumen-cloud.example', companyIndex: 2, contactIndex: 3, source: LeadSource.SOCIAL_MEDIA, status: LeadStatus.CONTACTED, priority: LeadPriority.MEDIUM, days: 31 },
    { id: '00000000-0000-4000-8000-000000000305', name: 'Cascade procurement inquiry', email: 'taylor@cascade-health.example', companyIndex: 1, contactIndex: 4, source: LeadSource.IMPORT, status: LeadStatus.CONVERTED, priority: LeadPriority.HIGH, days: 22 },
    { id: '00000000-0000-4000-8000-000000000306', name: 'Northstar data workspace', email: 'avery@northstar.example', companyIndex: 0, contactIndex: 0, source: LeadSource.MANUAL, status: LeadStatus.LOST, priority: LeadPriority.LOW, days: 15 },
    { id: '00000000-0000-4000-8000-000000000307', name: 'Lumen security assessment', email: 'casey@lumen-cloud.example', companyIndex: 2, contactIndex: 3, source: LeadSource.OTHER, status: LeadStatus.NEW, priority: LeadPriority.MEDIUM, days: 7 },
    { id: '00000000-0000-4000-8000-000000000308', name: 'Cascade renewal discovery', email: 'riley@cascade-health.example', companyIndex: 1, contactIndex: 2, source: LeadSource.REFERRAL, status: LeadStatus.QUALIFIED, priority: LeadPriority.HIGH, days: 2 },
  ];

  await Promise.all(
    leadRows.map((lead) =>
      prisma.lead.upsert({
        where: { id: lead.id },
        update: {},
        create: {
          id: lead.id,
          name: lead.name,
          email: lead.email,
          companyName: companyRows[lead.companyIndex].name,
          companyId: companyRows[lead.companyIndex].id,
          source: lead.source,
          status: lead.status,
          priority: lead.priority,
          assignedToId: rep.id,
          createdAt: daysAgo(lead.days),
        },
      }),
    ),
  );

  const stageAt = (position: number) => {
    const stage = pipeline.stages.find((item) => item.position === position);
    if (!stage) throw new Error(`Pipeline stage ${position} is missing.`);
    return stage;
  };

  const dealRows = [
    { id: '00000000-0000-4000-8000-000000000401', title: 'Northstar analytics rollout', companyIndex: 0, contactIndex: 0, leadIndex: 0, stagePosition: 2, amount: 24000, status: DealStatus.OPEN, closeIn: 28, days: 55 },
    { id: '00000000-0000-4000-8000-000000000402', title: 'Cascade operations platform', companyIndex: 1, contactIndex: 2, leadIndex: 2, stagePosition: 3, amount: 38500, status: DealStatus.OPEN, closeIn: 42, days: 34 },
    { id: '00000000-0000-4000-8000-000000000403', title: 'Lumen cloud migration', companyIndex: 2, contactIndex: 3, leadIndex: 3, stagePosition: 4, amount: 61000, status: DealStatus.OPEN, closeIn: 19, days: 18 },
    { id: '00000000-0000-4000-8000-000000000404', title: 'Cascade pilot engagement', companyIndex: 1, contactIndex: 4, leadIndex: 4, stagePosition: 5, amount: 12500, status: DealStatus.WON, closeIn: -12, days: 26 },
    { id: '00000000-0000-4000-8000-000000000405', title: 'Northstar legacy migration', companyIndex: 0, contactIndex: 1, leadIndex: 5, stagePosition: 6, amount: 8000, status: DealStatus.LOST, closeIn: -24, days: 39 },
  ];

  await Promise.all(
    dealRows.map((deal) =>
      prisma.deal.upsert({
        where: { id: deal.id },
        update: {},
        create: {
          id: deal.id,
          title: deal.title,
          leadId: leadRows[deal.leadIndex].id,
          companyId: companyRows[deal.companyIndex].id,
          contactId: contactRows[deal.contactIndex].id,
          pipelineId: pipeline.id,
          stageId: stageAt(deal.stagePosition).id,
          amount: deal.amount,
          currencyCode: 'USD',
          expectedCloseDate: daysFromNow(deal.closeIn),
          ownerId: rep.id,
          status: deal.status,
          createdAt: daysAgo(deal.days),
          stageHistory: {
            create: {
              toStageId: stageAt(deal.stagePosition).id,
              changedById: admin.id,
              note: 'Demo seed record',
            },
          },
        },
      }),
    ),
  );

  const taskRows = [
    { id: '00000000-0000-4000-8000-000000000501', title: 'Follow up on Northstar evaluation', companyIndex: 0, contactIndex: 0, leadIndex: 0, dealIndex: 0, status: TaskStatus.PENDING, dueDays: -2 },
    { id: '00000000-0000-4000-8000-000000000502', title: 'Prepare Cascade proposal review', companyIndex: 1, contactIndex: 2, leadIndex: 2, dealIndex: 1, status: TaskStatus.PENDING, dueDays: 3 },
    { id: '00000000-0000-4000-8000-000000000503', title: 'Send Lumen security checklist', companyIndex: 2, contactIndex: 3, leadIndex: 3, dealIndex: 2, status: TaskStatus.COMPLETED, dueDays: 0 },
    { id: '00000000-0000-4000-8000-000000000504', title: 'Confirm Cascade pilot handoff', companyIndex: 1, contactIndex: 4, leadIndex: 4, dealIndex: 3, status: TaskStatus.CANCELLED, dueDays: -6 },
  ];

  await Promise.all(
    taskRows.map((task, index) =>
      prisma.task.upsert({
        where: { id: task.id },
        update: {},
        create: {
          id: task.id,
          title: task.title,
          description: 'Synthetic demo task for local CRM walkthroughs.',
          dueAt: daysFromNow(task.dueDays),
          status: task.status,
          assignedToId: rep.id,
          leadId: leadRows[task.leadIndex].id,
          contactId: contactRows[task.contactIndex].id,
          companyId: companyRows[task.companyIndex].id,
          dealId: dealRows[task.dealIndex].id,
          ...(task.status === TaskStatus.COMPLETED ? { completedAt: daysAgo(1) } : {}),
          createdAt: daysAgo(5 + index * 6),
        },
      }),
    ),
  );

  const activityRows = [
    { id: '00000000-0000-4000-8000-000000000601', type: ActivityType.NOTE, subject: 'Initial account research', body: 'Reviewed Northstar account goals and current analytics stack.', companyIndex: 0, contactIndex: 0, leadIndex: 0, dealIndex: 0, days: 50 },
    { id: '00000000-0000-4000-8000-000000000602', type: ActivityType.CALL, subject: 'Discovery call', body: 'Discussed the Cascade operations workflow and timeline.', companyIndex: 1, contactIndex: 2, leadIndex: 2, dealIndex: 1, days: 29 },
    { id: '00000000-0000-4000-8000-000000000603', type: ActivityType.MEETING, subject: 'Solution review', body: 'Reviewed migration milestones with the Lumen team.', companyIndex: 2, contactIndex: 3, leadIndex: 3, dealIndex: 2, days: 16 },
    { id: '00000000-0000-4000-8000-000000000604', type: ActivityType.EMAIL, subject: 'Proposal sent', body: 'Shared the synthetic Cascade pilot proposal for review.', companyIndex: 1, contactIndex: 4, leadIndex: 4, dealIndex: 3, days: 10 },
    { id: '00000000-0000-4000-8000-000000000605', type: ActivityType.NOTE, subject: 'Renewal planning', body: 'Documented next steps for the Cascade renewal discussion.', companyIndex: 1, contactIndex: 2, leadIndex: 7, dealIndex: 1, days: 3 },
  ];

  await Promise.all(
    activityRows.map((activity) =>
      prisma.activity.upsert({
        where: { id: activity.id },
        update: {},
        create: {
          id: activity.id,
          type: activity.type,
          subject: activity.subject,
          body: activity.body,
          actorId: rep.id,
          companyId: companyRows[activity.companyIndex].id,
          contactId: contactRows[activity.contactIndex].id,
          leadId: leadRows[activity.leadIndex].id,
          dealId: dealRows[activity.dealIndex].id,
          occurredAt: daysAgo(activity.days),
        },
      }),
    ),
  );

  console.log('Seeded synthetic demo companies, contacts, leads, deals, tasks, and activities.');
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
