'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Send, Sparkles } from 'lucide-react';
import { apiFetch, ApiError } from '@/lib/api';
import { LoadingState, Notice, PageHeader, StatusBadge } from '@/components/feature-ui';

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
type Draft = {
  recipient: { id: string; type: RecipientType; name: string; email: string; company: string };
  subject: string;
  body: string;
  aiGenerated: boolean;
  configured: boolean;
  factsUsed: string[];
  message: string;
};

const TEMPLATE_TYPES = [
  ['INTRODUCTION', 'Introduction'],
  ['FOLLOW_UP', 'Follow-up'],
  ['PRODUCT_INQUIRY', 'Product inquiry'],
  ['MEETING_REQUEST', 'Meeting request'],
] as const;
const TONES = [
  ['PROFESSIONAL', 'Professional'],
  ['FRIENDLY', 'Friendly'],
  ['CONCISE', 'Concise'],
] as const;

export default function EmailGeneratorPage() {
  const [type, setType] = useState<RecipientType>('LEAD');
  const [search, setSearch] = useState('');
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [recipientId, setRecipientId] = useState('');
  const [templateType, setTemplateType] = useState<string>('INTRODUCTION');
  const [tone, setTone] = useState<string>('PROFESSIONAL');
  const [hint, setHint] = useState('');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadRecipients = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const query = new URLSearchParams({ type });
      if (search.trim()) query.set('search', search.trim());
      const response = await apiFetch<{ success: boolean; data: Recipient[] }>(`/email/recipients?${query.toString()}`);
      setRecipients(response.data);
      setRecipientId((current) => (response.data.some((r) => r.id === current) ? current : response.data[0]?.id ?? ''));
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

  async function generate() {
    if (!recipientId) {
      setError('Select a recipient first.');
      return;
    }
    setGenerating(true);
    setError('');
    setNotice('');
    try {
      const response = await apiFetch<{ success: boolean; data: Draft }>('/email/generate', {
        method: 'POST',
        body: JSON.stringify({ recipientType: type, recipientId, templateType, tone, hint: hint || undefined }),
      });
      setDraft(response.data);
      setNotice(response.data.message);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to generate a draft.');
    } finally {
      setGenerating(false);
    }
  }

  async function setConsent(consent: boolean) {
    if (!recipientId) return;
    if (!consent && !window.confirm('Revoke marketing consent for this recipient? Future emails will be blocked.')) return;
    setError('');
    try {
      await apiFetch('/email/consent', {
        method: 'POST',
        body: JSON.stringify({ recipientType: type, recipientId, consent }),
      });
      setNotice(consent ? 'Marketing consent recorded.' : 'Marketing consent revoked.');
      setDraft(null);
      await loadRecipients();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to update consent.');
    }
  }

  async function send() {
    if (!draft) return;
    if (!window.confirm(`Approve and send this email to ${draft.recipient.email}? Sending is queued and cannot be undone once the provider accepts it.`)) return;
    setSending(true);
    setError('');
    try {
      const response = await apiFetch<{ success: boolean; duplicate: boolean; message: string }>('/email/send', {
        method: 'POST',
        body: JSON.stringify({
          recipientType: draft.recipient.type,
          recipientId: draft.recipient.id,
          subject: draft.subject,
          body: draft.body,
          confirm: true,
        }),
      });
      setNotice(response.message);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to queue email.');
    } finally {
      setSending(false);
    }
  }

  const selected = recipients.find((recipient) => recipient.id === recipientId);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Email / Compose"
        title="AI Email Generator"
        subtitle="Drafts use CRM fields only. Review and edit every message before approving a send."
        actions={<Link className="btn-secondary" href="/email"><ArrowLeft className="h-4 w-4" /> Email hub</Link>}
      />

      {error ? <Notice>{error}</Notice> : null}
      {notice ? <Notice kind="info">{notice}</Notice> : null}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <div className="card-pad space-y-4">
          <h2 className="text-[15px] font-semibold text-white">Draft settings</h2>

          <div>
            <label className="label" htmlFor="recipient-type">Recipient type</label>
            <select
              id="recipient-type"
              className="input"
              value={type}
              onChange={(event) => {
                setType(event.target.value as RecipientType);
                setDraft(null);
              }}
            >
              <option value="LEAD">Lead</option>
              <option value="CONTACT">Contact</option>
            </select>
          </div>

          <div>
            <label className="label" htmlFor="recipient-search">Find recipient</label>
            <input
              id="recipient-search"
              className="input"
              placeholder="Search name, email, or company"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div>
            <label className="label" htmlFor="recipient">Recipient</label>
            {loading ? (
              <LoadingState label="Loading recipients..." />
            ) : recipients.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-700 p-3 text-[13px] text-slate-400">
                No {type.toLowerCase()} records match this search.
              </p>
            ) : (
              <select
                id="recipient"
                className="input"
                value={recipientId}
                onChange={(event) => {
                  setRecipientId(event.target.value);
                  setDraft(null);
                }}
              >
                {recipients.map((recipient) => (
                  <option key={recipient.id} value={recipient.id}>
                    {recipient.name} · {recipient.email ?? 'no email'}{recipient.sendable ? '' : ' (not sendable)'}
                  </option>
                ))}
              </select>
            )}
          </div>

          {selected ? (
            <div className="rounded-lg border border-white/5 bg-black/20 p-3 text-[12px] text-slate-400">
              <div className="flex items-center justify-between gap-2">
                <span>Consent</span>
                <div className="flex items-center gap-2">
                  <StatusBadge value={selected.consent ? 'VALID' : 'SKIPPED'} />
                  <button
                    className="btn-secondary h-7 px-2 text-[12px]"
                    type="button"
                    onClick={() => void setConsent(!selected.consent)}
                  >
                    {selected.consent ? 'Revoke' : 'Grant'}
                  </button>
                </div>
              </div>
              {!selected.sendable ? (
                <p className="mt-2 text-rose-300">This recipient needs consent, a valid email, and no suppression before sending.</p>
              ) : null}
            </div>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="template-type">Purpose</label>
              <select id="template-type" className="input" value={templateType} onChange={(e) => setTemplateType(e.target.value)}>
                {TEMPLATE_TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="tone">Tone</label>
              <select id="tone" className="input" value={tone} onChange={(e) => setTone(e.target.value)}>
                {TONES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="label" htmlFor="hint">Optional instruction</label>
            <textarea
              id="hint"
              className="input h-20 py-2"
              maxLength={1000}
              placeholder="Do not add any new customer facts."
              value={hint}
              onChange={(event) => setHint(event.target.value)}
            />
          </div>

          <button className="btn-primary w-full" type="button" onClick={() => void generate()} disabled={generating || !recipientId}>
            <Sparkles className="h-4 w-4" /> {generating ? 'Generating...' : 'Generate editable draft'}
          </button>
        </div>

        <div className="card-pad">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[15px] font-semibold text-white">Preview and approval</h2>
            {draft ? <StatusBadge value={draft.aiGenerated ? 'AI DRAFT' : 'CRM DRAFT'} /> : null}
          </div>

          {!draft ? (
            <div className="rounded-lg border border-dashed border-slate-700 px-4 py-12 text-center text-[13px] text-slate-400">
              Generate a draft to preview it here. Nothing is sent until you explicitly approve it.
            </div>
          ) : (
            <div className="space-y-4">
              {draft.factsUsed.length ? (
                <details className="rounded-lg border border-white/5 bg-black/20 p-3">
                  <summary className="cursor-pointer text-[12px] font-medium text-slate-300">CRM facts used</summary>
                  <ul className="mt-2 list-inside list-disc text-[12px] text-slate-400">
                    {draft.factsUsed.map((fact, index) => <li key={index}>{fact}</li>)}
                  </ul>
                </details>
              ) : null}

              <div>
                <label className="label" htmlFor="draft-subject">Subject</label>
                <input
                  id="draft-subject"
                  className="input"
                  value={draft.subject}
                  onChange={(event) => setDraft({ ...draft, subject: event.target.value })}
                />
              </div>
              <div>
                <label className="label" htmlFor="draft-body">Message</label>
                <textarea
                  id="draft-body"
                  className="input h-72 py-3 leading-relaxed"
                  value={draft.body}
                  onChange={(event) => setDraft({ ...draft, body: event.target.value })}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/5 pt-4">
                <p className="text-[12px] text-slate-400">
                  An unsubscribe link is added automatically to every marketing email.
                </p>
                <button
                  className="btn-primary"
                  type="button"
                  onClick={() => void send()}
                  disabled={sending || !selected?.sendable || !draft.subject.trim() || !draft.body.trim()}
                >
                  <Send className="h-4 w-4" /> {sending ? 'Queuing...' : 'Approve and send'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
