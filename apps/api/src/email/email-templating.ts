export interface RecipientFacts {
  id: string;
  recipientType: 'LEAD' | 'CONTACT';
  name: string;
  firstName: string;
  lastName: string;
  email: string;
  company: string;
  jobTitle: string;
  source: string;
  status: string;
}

/** Renders {{variable}} placeholders without inventing values for missing facts. */
export function renderTemplate(template: string, values: Record<string, string>): string {
  return template.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_match, key: string) => values[key] ?? '');
}

/** Marketing messages always carry a working unsubscribe link. */
export function prepareBody(
  body: string,
  values: Record<string, string>,
  unsubscribeLink: string,
): string {
  const rendered = renderTemplate(body, values);
  if (rendered.includes(unsubscribeLink)) return rendered;
  return `${rendered}\n\nTo unsubscribe from these emails: ${unsubscribeLink}`;
}

export function personalizationValues(
  facts: RecipientFacts,
  unsubscribeLink: string,
): Record<string, string> {
  return {
    first_name: facts.firstName,
    first_name_or_there: facts.firstName || 'there',
    last_name: facts.lastName,
    name: facts.name,
    email: facts.email,
    company: facts.company,
    job_title: facts.jobTitle,
    source: facts.source,
    status: facts.status,
    unsubscribe_link: unsubscribeLink,
  };
}
