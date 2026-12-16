'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Save } from 'lucide-react';
import { apiFetch, ApiError } from '@/lib/api';
import { LoadingState, Notice, PageHeader } from '@/components/feature-ui';

type RecipientType = 'LEAD' | 'CONTACT';
type Recipient = {
  id: string;
  type: RecipientType;
  name: string;
  email: string | null;
  company: string | null;
  consent: boolean;
  sendable: boolean;
};
type Template = {
  id: string;
  name: string;
  type: string;
  tone: string;
  subject: string;
  body: string;
};

const TONES = [
  ['PROFESSIONAL', 'Professional'],
  ['FRIENDLY', 'Friendly'],
  ['CONCISE', 'Concise'],
] as const;

export default function NewCampaignPage() {
  const router = useRouter();
  const [type, setType] = useState<RecipientType>('LEAD');
  const [search, setSearch] = useState('');
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [templateId, setTemplateId] = useState('');
  const [name, setName] = useState('');
  const [tone, setTone] = useState<string>('PROFESSIONAL');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadRecipients = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const query = new URLSearchParams({ type });
      if (search.trim()) query.set('search', search.trim());
      const response = await apiFetch<{ success: boolean; data: Recipient[] }>(`/email/recipients?${query.toString()}`);
      setRecipients(response.data);
      setSelected((current) => current.filter((id) => response.data.some((r) => r.id === id)));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load recipients.');
    } finally {
      setLoading(false);
    }
  }, [type, search]);

  useEffect(() => {
    const timer = setTimeout(() => void loadRecipients(), 250);
    return () => clearTimeout(timer);
  }, [loadRecipients]);

  useEffect(() => {
    apiFetch<{ success: boolean; data: Template[] }>('/email/templates')
      .then((response) => setTemplates(response.data.filter((template) => template.id)))
      .catch((err: unknown) => setError(err instanceof ApiError ? err.message : 'Unable to load templates.'));
  }, []);

  function applyTemplate(id: string) {
    setTemplateId(id);
    const template = templates.find((item) => item.id === id);
    if (template) {
      setSubject(template.subject);
      setBody(template.body);
      setTone(template.tone);
    }
  }

  async function create() {
    if (name.trim().length < 2) {
      setError('Give the campaign a name.');
      return;
    }
    if (selected.length === 0) {
      setError('Select at least one sendable recipient.');
      return;
    }
    if (subject.trim().length < 2 || body.trim().length < 2) {
      setError('Add a subject and message body.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const response = await apiFetch<{ success: boolean; data: { id: string } }>('/email/campaigns', {
        method: 'POST',
        body: JSON.stringify({
          name,
          recipientType: type,
          recipientIds: selected,
          templateId: templateId || undefined,
          tone,
          subject,
          body,
        }),
      });
      router.push(`/email/campaigns/${response.data.id}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to create campaign.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Email / Campaigns"
        title="New campaign"
        subtitle="Select consented recipients, choose a template, then review personalized previews before approval."
        actions={<Link className="btn-secondary" href="/email/campaigns"><ArrowLeft className="h-4 w-4" /> Campaigns</Link>}
      />

      {error ? <Notice>{error}</Notice> : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card-pad space-y-4">
          <h2 className="text-[15px] font-semibold text-white">Campaign details</h2>
          <div>
            <label className="label" htmlFor="campaign-name">Campaign name</label>
            <input id="campaign-name" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Q1 customer update" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="campaign-type">Recipient type</label>
              <select id="campaign-type" className="input" value={type} onChange={(e) => setType(e.target.value as RecipientType)}>
                <option value="LEAD">Lead</option>
                <option value="CONTACT">Contact</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="campaign-tone">Tone</label>
              <select id="campaign-tone" className="input" value={tone} onChange={(e) => setTone(e.target.value)}>
                {TONES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="label" htmlFor="campaign-template">Template</label>
            <select id="campaign-template" className="input" value={templateId} onChange={(e) => applyTemplate(e.target.value)}>
              <option value="">Custom message</option>
              {templates.map((template) => (
                <option key={template.id} value={template.id}>{template.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="campaign-subject">Subject</label>
            <input id="campaign-subject" className="input" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="An update for {{company}}" />
          </div>
          <div>
            <label className="label" htmlFor="campaign-body">Message</label>
            <textarea
              id="campaign-body"
              className="input h-56 py-3"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder={'Hi {{first_name}},\n\nYour message here.\n\n{{unsubscribe_link}}'}
            />
            <p className="mt-1 text-[12px] text-slate-500">Available: {'{{first_name}}'}, {'{{last_name}}'}, {'{{company}}'}, {'{{email}}'}, {'{{unsubscribe_link}}'}</p>
          </div>
        </div>

        <div className="card-pad">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-[15px] font-semibold text-white">Recipients</h2>
              <p className="text-[12px] text-slate-400">{selected.length} selected · only consented records can be selected.</p>
            </div>
          </div>
          <input
            className="input mb-3"
            placeholder="Search recipients"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search recipients"
          />
          {loading ? (
            <LoadingState label="Loading recipients..." />
          ) : recipients.length === 0 ? (
            <p className="rounded-lg border border-dashed border-slate-700 p-4 text-[13px] text-slate-400">No recipients match this search.</p>
          ) : (
            <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
              {recipients.map((recipient) => (
                <label
                  key={recipient.id}
                  className={`flex items-start gap-3 rounded-lg border p-3 text-[13px] ${recipient.sendable ? 'border-white/5 bg-black/20' : 'border-rose-400/15 bg-rose-500/5 opacity-70'}`}
                >
                  <input
                    type="checkbox"
                    className="mt-1 accent-cyan-400"
                    checked={selected.includes(recipient.id)}
                    disabled={!recipient.sendable}
                    onChange={(event) =>
                      setSelected((current) =>
                        event.target.checked ? [...current, recipient.id] : current.filter((id) => id !== recipient.id),
                      )
                    }
                  />
                  <span>
                    <span className="block font-medium text-slate-100">{recipient.name}</span>
                    <span className="block text-[12px] text-slate-400">{recipient.email ?? 'No email'} · {recipient.company ?? 'No company'}</span>
                    {!recipient.sendable ? <span className="block text-[12px] text-rose-300">Consent, email, or suppression check failed</span> : null}
                  </span>
                </label>
              ))}
            </div>
          )}
          <button className="btn-primary mt-4 w-full" type="button" onClick={() => void create()} disabled={saving}>
            <Save className="h-4 w-4" /> {saving ? 'Creating...' : 'Create draft campaign'}
          </button>
        </div>
      </div>
    </div>
  );
}
