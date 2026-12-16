import { AiClientService } from '../ai/ai-client.service';
import { EmailGenerationService } from './email-generation.service';
import { RecipientFacts } from './email-templating';
import { EmailTemplateType, EmailTone } from '@prisma/client';

const facts: RecipientFacts = {
  id: '11111111-1111-4111-8111-111111111111',
  recipientType: 'LEAD',
  name: 'Avery Morgan',
  firstName: 'Avery',
  lastName: 'Morgan',
  email: 'avery@example.com',
  company: 'Northstar Analytics',
  jobTitle: '',
  source: 'WEBSITE',
  status: 'NEW',
};

function aiClientMock() {
  return new AiClientService({ get: () => undefined } as never);
}

describe('EmailGenerationService', () => {
  it('uses a CRM-only deterministic draft when AI is unavailable', async () => {
    const ai = aiClientMock();
    jest.spyOn(ai, 'isConfigured').mockReturnValue(false);
    const service = new EmailGenerationService(ai);

    const draft = await service.generate(
      facts,
      EmailTemplateType.INTRODUCTION,
      EmailTone.PROFESSIONAL,
    );

    expect(draft.aiGenerated).toBe(false);
    expect(draft.configured).toBe(false);
    expect(draft.subject).toContain('Northstar Analytics');
    expect(draft.body).toContain('Avery');
    expect(draft.body).not.toMatch(/\d/);
    expect(draft.factsUsed.join('\n')).toContain('Company: Northstar Analytics');
  });

  it('accepts grounded AI output', async () => {
    const ai = aiClientMock();
    jest.spyOn(ai, 'isConfigured').mockReturnValue(true);
    jest.spyOn(ai, 'complete').mockResolvedValue(
      JSON.stringify({
        subject: 'Introducing Nexora CRM for Northstar Analytics',
        body: 'Hi Avery,\n\nNexora CRM helps teams organize customer relationships. Would you like an overview?',
      }),
    );
    const service = new EmailGenerationService(ai);

    const draft = await service.generate(
      facts,
      EmailTemplateType.INTRODUCTION,
      EmailTone.FRIENDLY,
    );

    expect(draft.aiGenerated).toBe(true);
    expect(draft.subject).toContain('Northstar Analytics');
  });

  it('rejects AI output that invents customer facts or numbers', async () => {
    const ai = aiClientMock();
    jest.spyOn(ai, 'isConfigured').mockReturnValue(true);
    jest.spyOn(ai, 'complete').mockResolvedValue(
      JSON.stringify({
        subject: 'Congratulations on your 2026 launch',
        body: 'Hi Avery, I saw your recent announcement and wanted to help with your new initiative.',
      }),
    );
    const service = new EmailGenerationService(ai);

    const draft = await service.generate(
      facts,
      EmailTemplateType.FOLLOW_UP,
      EmailTone.CONCISE,
    );

    expect(draft.aiGenerated).toBe(false);
    expect(draft.message).toContain('could not be verified as grounded');
    expect(draft.body).not.toMatch(/2026|recent announcement/i);
  });
});
