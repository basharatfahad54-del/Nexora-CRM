import { parse as parseCsv } from 'csv-parse/sync';
import * as XLSX from 'xlsx';
import { LeadPriority, LeadSource, LeadStatus } from '@prisma/client';

export const MAPPABLE_FIELDS = [
  'name',
  'firstName',
  'lastName',
  'email',
  'phone',
  'company',
  'jobTitle',
  'source',
  'status',
  'priority',
  'amount',
  'website',
  'industry',
  'notes',
] as const;

export type MappableField = (typeof MAPPABLE_FIELDS)[number];

export const FIELD_LABELS: Record<MappableField, string> = {
  name: 'Full name / record name',
  firstName: 'First name',
  lastName: 'Last name',
  email: 'Email address',
  phone: 'Phone number',
  company: 'Company name',
  jobTitle: 'Job title',
  source: 'Lead source',
  status: 'Lead status',
  priority: 'Lead priority',
  amount: 'Deal value',
  website: 'Website',
  industry: 'Industry',
  notes: 'Notes',
};

/** Common variants used to auto-detect unfamiliar column headers. */
const HEADER_SYNONYMS: Record<MappableField, string[]> = {
  name: ['name', 'fullname', 'fullname', 'leadname', 'contactname', 'prospect', 'person', 'customer'],
  firstName: ['firstname', 'first', 'givenname', 'fname', 'forename'],
  lastName: ['lastname', 'last', 'surname', 'familyname', 'lname'],
  email: ['email', 'emailaddress', 'mail', 'e-mail', 'workemail', 'emailid'],
  phone: ['phone', 'phonenumber', 'mobile', 'cell', 'telephone', 'contactnumber', 'tel'],
  company: ['company', 'companyname', 'organization', 'organisation', 'account', 'accountname', 'business'],
  jobTitle: ['jobtitle', 'title', 'position', 'role', 'designation'],
  source: ['source', 'leadsource', 'leadfrom', 'origin', 'channel', 'referral'],
  status: ['status', 'leadstatus', 'stage', 'state'],
  priority: ['priority', 'leadpriority', 'importance', 'urgency'],
  amount: ['amount', 'value', 'dealvalue', 'revenue', 'budget', 'price', 'expectedvalue'],
  website: ['website', 'url', 'web', 'site', 'domain'],
  industry: ['industry', 'sector', 'vertical', 'businesscategory'],
  notes: ['notes', 'note', 'description', 'comments', 'message', 'details'],
};

export const normalizeHeader = (value: string): string =>
  String(value ?? '')
    .replace(/^\uFEFF/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');

export interface ParsedFile {
  headers: string[];
  rows: Record<string, string>[];
}

export function parseFile(buffer: Buffer, fileName: string): ParsedFile {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.csv') || lower.endsWith('.txt')) {
    return parseCsvBuffer(buffer);
  }
  if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
    return parseExcelBuffer(buffer);
  }
  throw new Error('Unsupported file type. Upload a CSV or XLSX file.');
}

export function parseCsvBuffer(buffer: Buffer): ParsedFile {
  const rows = parseCsv(buffer, {
    bom: true,
    columns: true,
    skip_empty_lines: true,
    trim: true,
    relax_column_count: true,
    relax_quotes: true,
  }) as Record<string, unknown>[];
  const headers = rows.length ? Object.keys(rows[0]) : extractCsvHeaders(buffer);
  return { headers, rows: stringifyRows(rows, headers) };
}

function extractCsvHeaders(buffer: Buffer): string[] {
  const firstLine = buffer.toString('utf8').split(/\r?\n/)[0] ?? '';
  return firstLine.split(',').map((h) => h.replace(/^\uFEFF/, '').trim()).filter(Boolean);
}

export function parseExcelBuffer(buffer: Buffer): ParsedFile {
  const workbook = XLSX.read(buffer, { type: 'buffer', cellDates: true });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) return { headers: [], rows: [] };
  const sheet = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: '',
    raw: false,
  });
  const headers = rows.length
    ? Object.keys(rows[0])
    : Object.keys(XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { header: 1, defval: '' })[0] ?? {});
  return { headers, rows: stringifyRows(rows, headers) };
}

function stringifyRows(rows: Record<string, unknown>[], headers: string[]): Record<string, string>[] {
  return rows.map((row) => {
    const out: Record<string, string> = {};
    for (const header of headers) {
      const value = row[header];
      out[header] = value === null || value === undefined ? '' : String(value).trim();
    }
    return out;
  });
}

/** Deterministic field detection. Used as fallback and to validate AI suggestions. */
export function suggestMapping(headers: string[]): Record<string, MappableField | '__IGNORE__'> {
  const mapping: Record<string, MappableField | '__IGNORE__'> = {};
  const used = new Set<MappableField>();
  for (const header of headers) {
    const key = normalizeHeader(header);
    let match: MappableField | undefined;

    // Prefer exact aliases so "Company Name" maps to company instead of
    // matching the generic "name" synonym inside the longer header.
    for (const field of MAPPABLE_FIELDS) {
      if (used.has(field)) continue;
      if (HEADER_SYNONYMS[field].some((synonym) => key === synonym)) {
        match = field;
        break;
      }
    }

    // Fall back to distinctive substrings only; very short aliases such as
    // "name" or "web" are too ambiguous inside combined headers.
    if (!match) {
      for (const field of MAPPABLE_FIELDS) {
        if (used.has(field)) continue;
        if (HEADER_SYNONYMS[field].some((synonym) => synonym.length >= 5 && key.includes(synonym))) {
          match = field;
          break;
        }
      }
    }

    mapping[header] = match ?? '__IGNORE__';
    if (match) used.add(match);
  }
  return mapping;
}

export function sanitizeMapping(
  input: unknown,
  headers: string[],
): Record<string, MappableField | '__IGNORE__'> {
  const result = suggestMapping(headers);
  if (!input || typeof input !== 'object' || Array.isArray(input)) return result;
  const source = input as Record<string, unknown>;
  for (const header of headers) {
    if (!(header in source)) continue;
    const value = source[header];
    if (value === '__IGNORE__' || value === '' || value === null) {
      result[header] = '__IGNORE__';
    } else if (typeof value === 'string' && (MAPPABLE_FIELDS as readonly string[]).includes(value)) {
      result[header] = value as MappableField;
    }
  }
  return result;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidEmail(value?: string): boolean {
  if (!value) return false;
  return EMAIL_RE.test(value.trim()) && value.trim().length <= 254;
}

export function normalizePhone(value?: string): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const digits = trimmed.replace(/[^\d]/g, '');
  if (digits.length < 7 || digits.length > 15) return null;
  return trimmed.slice(0, 40);
}

export function normalizeSource(value?: string): LeadSource {
  const key = normalizeHeader(value ?? '');
  const map: Record<string, LeadSource> = {
    website: LeadSource.WEBSITE,
    web: LeadSource.WEBSITE,
    referral: LeadSource.REFERRAL,
    referralpartner: LeadSource.REFERRAL,
    socialmedia: LeadSource.SOCIAL_MEDIA,
    social: LeadSource.SOCIAL_MEDIA,
    campaign: LeadSource.CAMPAIGN,
    marketingcampaign: LeadSource.CAMPAIGN,
    import: LeadSource.IMPORT,
    csv: LeadSource.IMPORT,
    manual: LeadSource.MANUAL,
    other: LeadSource.OTHER,
  };
  return map[key] ?? LeadSource.IMPORT;
}

export function normalizeStatus(value?: string): LeadStatus {
  const key = normalizeHeader(value ?? '').toUpperCase();
  return (Object.values(LeadStatus) as string[]).includes(key)
    ? (key as LeadStatus)
    : LeadStatus.NEW;
}

export function normalizePriority(value?: string): LeadPriority {
  const key = normalizeHeader(value ?? '').toUpperCase();
  return (Object.values(LeadPriority) as string[]).includes(key)
    ? (key as LeadPriority)
    : LeadPriority.MEDIUM;
}

export function normalizeAmount(value?: string): number | null {
  if (!value) return null;
  const cleaned = String(value).replace(/[$,£€\s,]/g, '');
  if (!cleaned || !/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const amount = Number(cleaned);
  return Number.isFinite(amount) ? amount : null;
}

export function splitName(fullName?: string): { firstName: string; lastName: string } {
  const parts = (fullName ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { firstName: '', lastName: '' };
  if (parts.length === 1) return { firstName: parts[0], lastName: '' };
  return { firstName: parts[0], lastName: parts.slice(1).join(' ') };
}

export type ImportTargetType = 'LEAD' | 'CONTACT' | 'COMPANY';

export interface NormalizedRecord {
  name?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  company?: string;
  jobTitle?: string;
  source: LeadSource;
  status: LeadStatus;
  priority: LeadPriority;
  amount: number | null;
  website?: string;
  industry?: string;
  notes?: string;
}

export function normalizeRow(
  row: Record<string, string>,
  mapping: Record<string, MappableField | '__IGNORE__'>,
  target: ImportTargetType,
): NormalizedRecord {
  const values: Partial<Record<MappableField, string>> = {};
  for (const [header, field] of Object.entries(mapping)) {
    if (field === '__IGNORE__') continue;
    const value = row[header];
    if (value && value.trim()) values[field] = value.trim();
  }

  const fromName = splitName(values.name);
  const result: NormalizedRecord = {
    name: values.name,
    firstName: values.firstName || fromName.firstName,
    lastName: values.lastName || fromName.lastName,
    email: values.email?.toLowerCase(),
    phone: values.phone,
    company: values.company,
    jobTitle: values.jobTitle,
    source: normalizeSource(values.source),
    status: normalizeStatus(values.status),
    priority: normalizePriority(values.priority),
    amount: normalizeAmount(values.amount),
    website: values.website,
    industry: values.industry,
    notes: values.notes,
  };
  if (target === 'COMPANY' && !result.name) result.name = values.company;
  if (target === 'CONTACT' && !result.name) {
    result.name = [result.firstName, result.lastName].filter(Boolean).join(' ');
  }
  return result;
}

/** Returns a list of human-readable validation errors for one normalized row. */
export function validateRecord(
  record: NormalizedRecord,
  target: ImportTargetType,
  duplicateInFile = false,
): string[] {
  const errors: string[] = [];
  if (target === 'COMPANY') {
    if (!record.name) errors.push('Company name is required.');
  } else if (target === 'CONTACT') {
    if (!record.firstName || !record.lastName) {
      errors.push('First name and last name (or a full name) are required.');
    }
    if (record.email && !isValidEmail(record.email)) errors.push('Invalid email address.');
    if (!record.email && !record.phone) errors.push('Email address or phone number is required.');
  } else {
    if (!record.name && !record.email) errors.push('Lead name or email address is required.');
    if (record.email && !isValidEmail(record.email)) errors.push('Invalid email address.');
  }
  if (record.phone && !normalizePhone(record.phone)) {
    errors.push('Phone number must contain 7-15 digits.');
  }
  if (record.amount !== null && record.amount < 0) errors.push('Deal value cannot be negative.');
  if (duplicateInFile) errors.push('This record also appears on another row in the uploaded file.');
  return errors;
}

export function aiMappingPrompt(headers: string[], sampleRows: Record<string, string>[]): string {
  const allowed = MAPPABLE_FIELDS.join(', ');
  return [
    'Map each spreadsheet column to the best matching CRM field.',
    `Allowed target fields: ${allowed}, __IGNORE__.`,
    'Return JSON only: {"Original Column Name":"TARGET_FIELD"}.',
    'Use __IGNORE__ for columns that do not map to a CRM field.',
    'Columns: ' + JSON.stringify(headers),
    'Sample rows: ' + JSON.stringify(sampleRows.slice(0, 3)),
  ].join('\n');
}
