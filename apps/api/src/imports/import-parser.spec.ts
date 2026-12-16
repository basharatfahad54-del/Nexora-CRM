import {
  isValidEmail,
  normalizeHeader,
  normalizeRow,
  parseCsvBuffer,
  sanitizeMapping,
  suggestMapping,
  validateRecord,
} from './import-parser';

describe('smart import parser', () => {
  it('detects familiar and unfamiliar column headers', () => {
    const headers = [
      'Full Name',
      'Email Address',
      'Phone Number',
      'Organization',
      'Lead Origin',
      'Job Title',
      'Random Notes 2026',
    ];
    const mapping = suggestMapping(headers);
    expect(mapping).toEqual({
      'Full Name': 'name',
      'Email Address': 'email',
      'Phone Number': 'phone',
      Organization: 'company',
      'Lead Origin': 'source',
      'Job Title': 'jobTitle',
      'Random Notes 2026': 'notes',
    });
    expect(normalizeHeader('\uFEFFE-Mail Address')).toBe('emailaddress');
  });

  it('maps company and contact headers to distinct lead fields', () => {
    const headers = [
      'Company Name',
      'Website',
      'Industry',
      'City / Country',
      'Contact Name',
      'Job Title',
      'Email',
      'Phone (Demo)',
      'Employees',
      'Lead Source',
      'Lead Status',
      'Notes',
    ];
    const mapping = suggestMapping(headers);

    expect(mapping).toMatchObject({
      'Company Name': 'company',
      'Contact Name': 'name',
      Website: 'website',
      Industry: 'industry',
      Email: 'email',
      'Phone (Demo)': 'phone',
      'Job Title': 'jobTitle',
      'Lead Source': 'source',
      'Lead Status': 'status',
      Notes: 'notes',
    });
    expect(mapping['City / Country']).toBe('__IGNORE__');
    expect(mapping.Employees).toBe('__IGNORE__');

    const row = normalizeRow(
      {
        'Company Name': 'Apex Digital Solutions',
        'Contact Name': 'Ali Raza',
        Email: 'ali.raza@apexdigital.example',
        'Phone (Demo)': '+92-300-000-0101',
        'Lead Source': 'Website',
        'Lead Status': 'New',
        Notes: 'Interested in CRM automation',
      },
      mapping,
      'LEAD',
    );
    expect(row.name).toBe('Ali Raza');
    expect(row.company).toBe('Apex Digital Solutions');
    expect(validateRecord(row, 'LEAD')).toEqual([]);
  });

  it('parses CSV rows and validates email, phone, and file-level duplicates', () => {
    const csv = Buffer.from(
      'Full Name,Email Address,Phone Number\nAvery Morgan,avery@example.com,+1 415 555 0101\nAvery Morgan,avery@example.com,4155550101\nBad Row,not-an-email,123\n',
      'utf8',
    );
    const parsed = parseCsvBuffer(csv);
    const mapping = suggestMapping(parsed.headers);
    const rows = parsed.rows.map((row) => normalizeRow(row, mapping, 'LEAD'));

    expect(parsed.rows).toHaveLength(3);
    expect(validateRecord(rows[0], 'LEAD')).toEqual([]);
    expect(validateRecord(rows[1], 'LEAD', true)).toContain(
      'This record also appears on another row in the uploaded file.',
    );
    expect(validateRecord(rows[2], 'LEAD')).toContain('Invalid email address.');
    expect(isValidEmail('user@example.com')).toBe(true);
    expect(isValidEmail('user@example')).toBe(false);
  });

  it('applies manual mapping corrections including ignored columns', () => {
    const headers = ['Full Name', 'Email Address', 'Internal ID'];
    const mapping = sanitizeMapping(
      {
        'Full Name': 'name',
        'Email Address': '__IGNORE__',
        'Internal ID': 'email',
      },
      headers,
    );
    const row = normalizeRow(
      { 'Full Name': 'Jordan Lee', 'Email Address': 'jordan@example.com', 'Internal ID': 'id-9' },
      mapping,
      'CONTACT',
    );
    expect(mapping['Email Address']).toBe('__IGNORE__');
    expect(mapping['Internal ID']).toBe('email');
    expect(row.email).toBe('id-9');
    expect(validateRecord(row, 'CONTACT')).toContain('Invalid email address.');
  });
});
