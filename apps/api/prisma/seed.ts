import 'dotenv/config';
import {
  ActivityType,
  DealStatus,
  LeadPriority,
  LeadSource,
  LeadStatus,
  Prisma,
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

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error('DATABASE_URL must be set before running the demo seed.');
  let databaseHost: string;
  try {
    databaseHost = new URL(databaseUrl).hostname.toLowerCase();
  } catch {
    throw new Error('DATABASE_URL must be a valid PostgreSQL URL before running the demo seed.');
  }
  if (!['localhost', '127.0.0.1', '::1', '[::1]'].includes(databaseHost)) {
    throw new Error('Demo seed data is restricted to a local database.');
  }

  const existingCounts = await Promise.all([
    prisma.user.count(),
    prisma.company.count(),
    prisma.contact.count(),
    prisma.lead.count(),
    prisma.pipeline.count(),
    prisma.pipelineStage.count(),
    prisma.deal.count(),
    prisma.task.count(),
    prisma.activity.count(),
    prisma.emailTemplate.count(),
  ]);
  if (existingCounts.some((count) => count > 0)) {
    console.info('Demo seed skipped: the database already contains CRM or user data.');
    return;
  }

  const passwordHash = await bcrypt.hash('Admin@12345', 10);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@nexora.local' },
    update: { passwordHash, isActive: true },
    create: {
      name: 'Nexora Admin',
      email: 'admin@nexora.local',
      passwordHash,
      role: Role.ADMIN,
      isActive: true,
    },
  });
  const rep = await prisma.user.upsert({
    where: { email: 'rep@nexora.local' },
    update: { passwordHash, isActive: true },
    create: {
      name: 'Sales Rep',
      email: 'rep@nexora.local',
      passwordHash,
      role: Role.SALES_REP,
      isActive: true,
    },
  });

  const companyNames = [
    'Northstar Analytics',
    'Cascade Health Group',
    'Lumen Cloud Systems',
    'Apex Financial',
    'Summit Logistics',
    'Valor Marketing',
    'Elite Tech Solutions',
    'Phoenix Real Estate',
    'OceanView Properties',
    'Gemini Investments',
  ];
  const industries = [
    'Software',
    'Healthcare',
    'Cloud Services',
    'Finance',
    'Logistics',
    'Marketing',
    'Technology',
    'Real Estate',
    'Real Estate',
    'Investments',
  ];
  const companyData: Prisma.CompanyCreateManyInput[] = companyNames.map((name, i) => ({
    name,
    industry: industries[i],
    website: `https://${name.toLowerCase().replace(/ /g, '-')}.example`,
    ownerId: i === 0 ? rep.id : admin.id,
    createdAt: daysAgo(60 + i),
  }));
  const companies = await prisma.company.createManyAndReturn({ data: companyData });

  const contactDataRaw: Array<{
    firstName: string;
    lastName: string;
    email: string;
    jobTitle: string;
    companyIndex: number;
  }> = [
    { firstName: 'Avery', lastName: 'Morgan', email: 'avery@northstar.example', jobTitle: 'VP of Operations', companyIndex: 0 },
    { firstName: 'Jordan', lastName: 'Lee', email: 'jordan@northstar.example', jobTitle: 'Sales Director', companyIndex: 0 },
    { firstName: 'Riley', lastName: 'Patel', email: 'riley@cascade-health.example', jobTitle: 'Procurement Lead', companyIndex: 1 },
    { firstName: 'Casey', lastName: 'Nguyen', email: 'casey@lumen-cloud.example', jobTitle: 'IT Manager', companyIndex: 2 },
    { firstName: 'Taylor', lastName: 'Brooks', email: 'taylor@cascade-health.example', jobTitle: 'Finance Director', companyIndex: 1 },
    { firstName: 'Quinn', lastName: 'Anderson', email: 'quinn@apex-financial.example', jobTitle: 'Chief Revenue Officer', companyIndex: 3 },
    { firstName: 'Pat', lastName: 'Sullivan', email: 'pat@summit-logistics.example', jobTitle: 'Operations Manager', companyIndex: 4 },
    { firstName: 'Riley', lastName: 'Kim', email: 'riley@valormarketing.example', jobTitle: 'Creative Director', companyIndex: 5 },
    { firstName: 'Drew', lastName: 'Hernandez', email: 'drew@apex-financial.example', jobTitle: 'Account Manager', companyIndex: 3 },
    { firstName: 'Sky', lastName: 'Nelson', email: 'sky@gemini-investments.example', jobTitle: 'Partner', companyIndex: 9 },
    { firstName: 'Morgan', lastName: 'Reed', email: 'morgan@northstar.example', jobTitle: 'Marketing Manager', companyIndex: 0 },
    { firstName: 'Leslie', lastName: 'Kim', email: 'leslie@cascade-health.example', jobTitle: 'HR Director', companyIndex: 1 },
    { firstName: 'Carol', lastName: 'Wright', email: 'carol@lumen-cloud.example', jobTitle: 'Finance Lead', companyIndex: 2 },
    { firstName: 'Peter', lastName: 'Phillips', email: 'peter@apex-financial.example', jobTitle: 'Senior Associate', companyIndex: 3 },
    { firstName: 'Diana', lastName: 'Evans', email: 'diana@gemini-investments.example', jobTitle: 'Director', companyIndex: 9 },
  ];
  const contactData: Prisma.ContactCreateManyInput[] = contactDataRaw.map((c, i) => ({
    firstName: c.firstName,
    lastName: c.lastName,
    email: c.email,
    jobTitle: c.jobTitle,
    companyId: companies[c.companyIndex].id,
    ownerId: rep.id,
    marketingConsent: true,
    consentUpdatedAt: daysAgo(5),
    createdAt: daysAgo(30 + i),
  }));
  const contacts = await prisma.contact.createManyAndReturn({ data: contactData });

  const leadDataRaw: Array<{
    name: string;
    email: string;
    companyIndex: number;
    source: LeadSource;
    status: LeadStatus;
    priority: LeadPriority;
  }> = [
    { name: 'Northstar platform evaluation', email: 'avery@northstar.example', companyIndex: 0, source: LeadSource.WEBSITE, status: LeadStatus.NEW, priority: LeadPriority.HIGH },
    { name: 'Northstar analytics expansion', email: 'jordan@northstar.example', companyIndex: 0, source: LeadSource.REFERRAL, status: LeadStatus.CONTACTED, priority: LeadPriority.MEDIUM },
    { name: 'Cascade care operations', email: 'riley@cascade-health.example', companyIndex: 1, source: LeadSource.CAMPAIGN, status: LeadStatus.QUALIFIED, priority: LeadPriority.HIGH },
    { name: 'Lumen infrastructure review', email: 'casey@lumen-cloud.example', companyIndex: 2, source: LeadSource.SOCIAL_MEDIA, status: LeadStatus.CONTACTED, priority: LeadPriority.MEDIUM },
    { name: 'Cascade procurement inquiry', email: 'taylor@cascade-health.example', companyIndex: 1, source: LeadSource.IMPORT, status: LeadStatus.CONVERTED, priority: LeadPriority.HIGH },
    { name: 'Northstar data workspace', email: 'morgan@northstar.example', companyIndex: 0, source: LeadSource.MANUAL, status: LeadStatus.LOST, priority: LeadPriority.LOW },
    { name: 'Lumen security assessment', email: 'carol@lumen-cloud.example', companyIndex: 2, source: LeadSource.OTHER, status: LeadStatus.NEW, priority: LeadPriority.MEDIUM },
    { name: 'Cascade renewal discovery', email: 'leslie@cascade-health.example', companyIndex: 1, source: LeadSource.REFERRAL, status: LeadStatus.QUALIFIED, priority: LeadPriority.HIGH },
    { name: 'Apex financial review', email: 'quinn@apex-financial.example', companyIndex: 3, source: LeadSource.WEBSITE, status: LeadStatus.NEW, priority: LeadPriority.HIGH },
    { name: 'Gemini investment opportunity', email: 'sky@gemini-investments.example', companyIndex: 9, source: LeadSource.REFERRAL, status: LeadStatus.NEW, priority: LeadPriority.MEDIUM },
  ];
  const leadData: Prisma.LeadCreateManyInput[] = leadDataRaw.map((l, i) => ({
    name: l.name,
    email: l.email,
    companyName: companyNames[l.companyIndex],
    companyId: companies[l.companyIndex].id,
    source: l.source,
    status: l.status,
    priority: l.priority,
    assignedToId: rep.id,
    marketingConsent: true,
    consentUpdatedAt: daysAgo(5),
    createdAt: daysAgo(90 - i),
  }));
  const leads = await prisma.lead.createManyAndReturn({ data: leadData });

  const pipeline = await prisma.pipeline.create({
    data: {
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
  const stageAt = (position: number) => {
    const stage = pipeline.stages.find((s) => s.position === position);
    if (!stage) throw new Error(`Missing demo pipeline stage ${position}`);
    return stage;
  };

  const dealDataRaw: Array<{
    title: string;
    leadIndex: number;
    companyIndex: number;
    contactIndex: number;
    stagePosition: number;
    amount: number;
    status: DealStatus;
    closeIn: number;
    days: number;
  }> = [
    { title: 'Northstar analytics rollout', leadIndex: 0, companyIndex: 0, contactIndex: 0, stagePosition: 2, amount: 24000, status: DealStatus.OPEN, closeIn: 28, days: 55 },
    { title: 'Cascade operations platform', leadIndex: 2, companyIndex: 1, contactIndex: 2, stagePosition: 3, amount: 38500, status: DealStatus.OPEN, closeIn: 42, days: 34 },
    { title: 'Lumen cloud migration', leadIndex: 3, companyIndex: 2, contactIndex: 3, stagePosition: 4, amount: 61000, status: DealStatus.OPEN, closeIn: 19, days: 18 },
    { title: 'Cascade pilot engagement', leadIndex: 4, companyIndex: 1, contactIndex: 4, stagePosition: 5, amount: 12500, status: DealStatus.WON, closeIn: -12, days: 26 },
    { title: 'Northstar legacy migration', leadIndex: 5, companyIndex: 0, contactIndex: 1, stagePosition: 6, amount: 8000, status: DealStatus.LOST, closeIn: -24, days: 39 },
    { title: 'Apex financial audit', leadIndex: 8, companyIndex: 3, contactIndex: 5, stagePosition: 2, amount: 45000, status: DealStatus.OPEN, closeIn: 35, days: 41 },
    { title: 'Summit logistics onboarding', leadIndex: 9, companyIndex: 4, contactIndex: 6, stagePosition: 3, amount: 28000, status: DealStatus.OPEN, closeIn: 21, days: 30 },
    { title: 'Valor marketing campaign', leadIndex: 9, companyIndex: 5, contactIndex: 7, stagePosition: 4, amount: 18000, status: DealStatus.OPEN, closeIn: 14, days: 19 },
    { title: 'Elite Tech Solutions contract', leadIndex: 9, companyIndex: 6, contactIndex: 8, stagePosition: 5, amount: 52000, status: DealStatus.WON, closeIn: -8, days: 28 },
    { title: 'Phoenix real estate deal', leadIndex: 9, companyIndex: 7, contactIndex: 9, stagePosition: 6, amount: 35000, status: DealStatus.LOST, closeIn: -20, days: 36 },
    { title: 'OceanView properties sale', leadIndex: 9, companyIndex: 8, contactIndex: 10, stagePosition: 4, amount: 27500, status: DealStatus.OPEN, closeIn: 10, days: 12 },
    { title: 'Gemini investments partnership', leadIndex: 9, companyIndex: 9, contactIndex: 9, stagePosition: 2, amount: 85000, status: DealStatus.OPEN, closeIn: 50, days: 58 },
  ];
  const deals = await Promise.all(
    dealDataRaw.map(async (d) =>
      prisma.deal.create({
        data: {
          title: d.title,
          leadId: leads[d.leadIndex].id,
          companyId: companies[d.companyIndex].id,
          contactId: contacts[d.contactIndex].id,
          pipelineId: pipeline.id,
          stageId: stageAt(d.stagePosition).id,
          amount: d.amount,
          currencyCode: 'USD',
          expectedCloseDate: daysFromNow(d.closeIn),
          ownerId: rep.id,
          status: d.status,
          createdAt: daysAgo(d.days),
          stageHistory: {
            create: {
              toStageId: stageAt(d.stagePosition).id,
              changedById: admin.id,
              note: 'Demo seed record',
            },
          },
        },
      }),
    ),
  );

  const taskDataRaw: Array<{
    title: string;
    leadIndex: number;
    contactIndex: number;
    companyIndex: number;
    dealIndex: number;
    status: TaskStatus;
    dueDays: number;
  }> = [
    { title: 'Follow up on Northstar evaluation', leadIndex: 0, contactIndex: 0, companyIndex: 0, dealIndex: 0, status: TaskStatus.PENDING, dueDays: -2 },
    { title: 'Prepare Cascade proposal review', leadIndex: 2, contactIndex: 2, companyIndex: 1, dealIndex: 1, status: TaskStatus.PENDING, dueDays: 3 },
    { title: 'Send Lumen security checklist', leadIndex: 3, contactIndex: 3, companyIndex: 2, dealIndex: 2, status: TaskStatus.COMPLETED, dueDays: 0 },
    { title: 'Confirm Cascade pilot handoff', leadIndex: 4, contactIndex: 4, companyIndex: 1, dealIndex: 3, status: TaskStatus.CANCELLED, dueDays: -6 },
    { title: 'Follow up with Apex Financial', leadIndex: 8, contactIndex: 5, companyIndex: 3, dealIndex: 5, status: TaskStatus.PENDING, dueDays: 5 },
    { title: 'Send Summit logistics proposal', leadIndex: 9, contactIndex: 6, companyIndex: 4, dealIndex: 6, status: TaskStatus.PENDING, dueDays: 2 },
    { title: 'Negotiate Elite Tech contract', leadIndex: 9, contactIndex: 8, companyIndex: 6, dealIndex: 7, status: TaskStatus.PENDING, dueDays: 10 },
    { title: 'Close Gemini investments deal', leadIndex: 9, contactIndex: 9, companyIndex: 9, dealIndex: 11, status: TaskStatus.PENDING, dueDays: 15 },
    { title: 'Renewal call with Cascade Health', leadIndex: 7, contactIndex: 11, companyIndex: 1, dealIndex: 3, status: TaskStatus.PENDING, dueDays: -3 },
    { title: 'Lumen migration kickoff', leadIndex: 3, contactIndex: 12, companyIndex: 2, dealIndex: 2, status: TaskStatus.PENDING, dueDays: 7 },
    { title: 'Northstar renewal discussion', leadIndex: 1, contactIndex: 10, companyIndex: 0, dealIndex: 0, status: TaskStatus.PENDING, dueDays: -1 },
    { title: 'Phoenix properties follow-up', leadIndex: 9, contactIndex: 9, companyIndex: 7, dealIndex: 9, status: TaskStatus.COMPLETED, dueDays: -5 },
  ];
  const taskData: Prisma.TaskCreateManyInput[] = taskDataRaw.map((t, i) => ({
    title: t.title,
    description: 'Synthetic demo task for local CRM walkthroughs.',
    dueAt: daysFromNow(t.dueDays),
    status: t.status,
    assignedToId: rep.id,
    leadId: leads[t.leadIndex].id,
    contactId: contacts[t.contactIndex].id,
    companyId: companies[t.companyIndex].id,
    dealId: deals[t.dealIndex].id,
    ...(t.status === TaskStatus.COMPLETED ? { completedAt: daysAgo(1) } : {}),
    createdAt: daysAgo(10 + i * 4),
  }));
  const tasks = await prisma.task.createManyAndReturn({ data: taskData });

  const activityDataRaw: Array<{
    type: ActivityType;
    subject: string;
    body: string;
    companyIndex: number;
    contactIndex: number;
    leadIndex: number;
    dealIndex: number;
    days: number;
  }> = [
    { type: ActivityType.NOTE, subject: 'Initial account research', body: 'Reviewed Northstar account goals and current analytics stack.', companyIndex: 0, contactIndex: 0, leadIndex: 0, dealIndex: 0, days: 50 },
    { type: ActivityType.CALL, subject: 'Discovery call', body: 'Discussed the Cascade operations workflow and timeline.', companyIndex: 1, contactIndex: 2, leadIndex: 2, dealIndex: 1, days: 29 },
    { type: ActivityType.MEETING, subject: 'Solution review', body: 'Reviewed migration milestones with the Lumen team.', companyIndex: 2, contactIndex: 3, leadIndex: 3, dealIndex: 2, days: 16 },
    { type: ActivityType.EMAIL, subject: 'Proposal sent', body: 'Shared the synthetic Cascade pilot proposal for review.', companyIndex: 1, contactIndex: 4, leadIndex: 4, dealIndex: 3, days: 10 },
    { type: ActivityType.NOTE, subject: 'Renewal planning', body: 'Documented next steps for the Cascade renewal discussion.', companyIndex: 1, contactIndex: 11, leadIndex: 7, dealIndex: 3, days: 3 },
    { type: ActivityType.CALL, subject: 'Follow-up call', body: 'Checked in on Apex financial audit timeline.', companyIndex: 3, contactIndex: 5, leadIndex: 8, dealIndex: 5, days: 8 },
    { type: ActivityType.MEETING, subject: 'Partnership discussion', body: 'Discussed Gemini investments partnership structure.', companyIndex: 9, contactIndex: 9, leadIndex: 9, dealIndex: 11, days: 2 },
  ];
  const activityData: Prisma.ActivityCreateManyInput[] = activityDataRaw.map((a) => ({
    type: a.type,
    subject: a.subject,
    body: a.body,
    actorId: rep.id,
    companyId: companies[a.companyIndex].id,
    contactId: contacts[a.contactIndex].id,
    leadId: leads[a.leadIndex].id,
    dealId: deals[a.dealIndex].id,
    occurredAt: daysAgo(a.days),
  }));
  const activities = await prisma.activity.createManyAndReturn({ data: activityData });

  await prisma.emailTemplate.createMany({
    data: [
      {
        name: 'Introduction',
        type: 'INTRODUCTION',
        tone: 'PROFESSIONAL',
        subject: 'Introducing Nexora CRM for {{company}}',
        body: 'Hi {{first_name}},\n\nI wanted to introduce Nexora CRM and how it helps teams keep every customer relationship organized.\n\nWould you be open to a short conversation this week?\n\nBest regards,\nNexora Team\n\n{{unsubscribe_link}}',
        description: 'First touch for a new lead or contact',
        createdById: admin.id,
      },
      {
        name: 'Friendly follow-up',
        type: 'FOLLOW_UP',
        tone: 'FRIENDLY',
        subject: 'Following up, {{first_name}}',
        body: 'Hi {{first_name}},\n\nJust checking in after our conversation about {{company}}. Let me know if there is anything I can help with.\n\nBest,\nNexora Team\n\n{{unsubscribe_link}}',
        description: 'Short check-in after prior contact',
        createdById: admin.id,
      },
      {
        name: 'Meeting request',
        type: 'MEETING_REQUEST',
        tone: 'CONCISE',
        subject: 'A quick meeting about {{company}}?',
        body: 'Hi {{first_name}},\n\nWould you have 15 minutes this week to discuss how Nexora CRM supports {{company}}?\n\nThanks,\nNexora Team\n\n{{unsubscribe_link}}',
        description: 'Request a short discovery call',
        createdById: admin.id,
      },
    ],
  });

  console.log(
    `Demo data seeded: ${companies.length} companies, ${contacts.length} contacts, ${leads.length} leads, ${deals.length} deals, ${tasks.length} tasks, ${activities.length} activities`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
