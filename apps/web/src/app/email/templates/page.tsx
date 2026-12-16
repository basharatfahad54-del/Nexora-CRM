'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Pencil, Plus, Save } from 'lucide-react';
import { apiFetch, ApiError, formatDate } from '@/lib/api';
import { LoadingState, Notice, PageHeader, StatusBadge } from '@/components/feature-ui';

type Template = {
  id: string;
  name: string;
  type: string;
  tone: string;
  subject: string;
  body: string;
  isActive: boolean;
  createdAt: string;
};

const TYPES = [
  ['INTRODUCTION', 'Introduction'],
  ['FOLLOW_UP', 'Follow-up'],
  ['PRODUCT_INQUIRY', 'Product inquiry'],
  ['MEETING_REQUEST', 'Meeting request'],
  ['CUSTOM', 'Custom'],
] as const;
const TONES = [
  ['PROFESSIONAL', 'Professional'],
  ['FRIENDLY', 'Friendly'],
  ['CONCISE', 'Concise'],
] as const;
const emptyForm = { name: '', type: 'INTRODUCTION', tone: 'PROFESSIONAL', subject: '', body: '' };

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [form, setForm] = useState({ ...emptyForm });
  const [editingId, setEditingId] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await apiFetch<{ success: boolean; data: Template[] }>('/email/templates');
      setTemplates(response.data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load templates.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function save() {
    if (form.name.trim().length < 2 || form.subject.trim().length < 2 || form.body.trim().length < 2) {
      setError('Name, subject, and body are required.');
      return;
    }
    setSaving(true);
    setError('');
    setNotice('');
    try {
      if (editingId) {
        await apiFetch(`/email/templates/${editingId}`, { method: 'PATCH', body: JSON.stringify(form) });
        setNotice('Template updated.');
      } else {
        await apiFetch('/email/templates', { method: 'POST', body: JSON.stringify(form) });
        setNotice('Template created.');
      }
      setForm({ ...emptyForm });
      setEditingId('');
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to save template.');
    } finally {
      setSaving(false);
    }
  }

  function edit(template: Template) {
    setEditingId(template.id);
    setForm({
      name: template.name,
      type: template.type,
      tone: template.tone,
      subject: template.subject,
      body: template.body,
    });
    setNotice('');
    setError('');
  }

  async function toggleActive(template: Template) {
    setError('');
    try {
      await apiFetch(`/email/templates/${template.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !template.isActive }),
      });
      setNotice(template.isActive ? 'Template deactivated.' : 'Template activated.');
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to update template.');
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Email / Templates"
        title="Templates"
        subtitle="Reusable starting points for campaigns. Every send is still personalized and approved."
        actions={<Link className="btn-secondary" href="/email"><ArrowLeft className="h-4 w-4" /> Email hub</Link>}
      />

      {error ? <Notice>{error}</Notice> : null}
      {notice ? <Notice kind="success">{notice}</Notice> : null}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="card-pad">
          {loading ? <LoadingState label="Loading templates..." /> : templates.length === 0 ? (
            <p className="text-[13px] text-slate-400">No templates exist yet.</p>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Name</th><th>Type</th><th>Status</th><th>Updated</th><th /></tr></thead>
                <tbody>
                  {templates.map((template) => (
                    <tr key={template.id}>
                      <td>
                        <span className="font-medium text-slate-100">{template.name}</span>
                        <div className="max-w-[220px] truncate text-[12px] text-slate-500">{template.subject}</div>
                      </td>
                      <td className="text-[12px]">{template.type.replaceAll('_', ' ')}</td>
                      <td><StatusBadge value={template.isActive ? 'VALID' : 'SKIPPED'} /></td>
                      <td className="text-[12px] text-slate-400">{formatDate(template.createdAt)}</td>
                      <td>
                        <div className="flex gap-1">
                          <button className="btn-ghost h-7 px-2" type="button" onClick={() => edit(template)} aria-label={`Edit ${template.name}`}>
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button className="btn-ghost h-7 px-2 text-[12px]" type="button" onClick={() => void toggleActive(template)}>
                            {template.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <form
          className="card-pad space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-semibold text-white">{editingId ? 'Edit template' : 'New template'}</h2>
            {editingId ? (
              <button className="btn-ghost h-7 px-2 text-[12px]" type="button" onClick={() => { setEditingId(''); setForm({ ...emptyForm }); }}>
                Cancel edit
              </button>
            ) : null}
          </div>
          <div>
            <label className="label" htmlFor="template-name">Name</label>
            <input id="template-name" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="label" htmlFor="template-type">Type</label>
              <select id="template-type" className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                {TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="template-tone">Tone</label>
              <select id="template-tone" className="input" value={form.tone} onChange={(e) => setForm({ ...form, tone: e.target.value })}>
                {TONES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="label" htmlFor="template-subject">Subject</label>
            <input id="template-subject" className="input" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="template-body">Body</label>
            <textarea
              id="template-body"
              className="input h-48 py-2"
              value={form.body}
              onChange={(e) => setForm({ ...form, body: e.target.value })}
              placeholder={'Hi {{first_name}},\n\nYour message.\n\n{{unsubscribe_link}}'}
            />
          </div>
          <button className="btn-primary w-full" type="submit" disabled={saving}>
            <Save className="h-4 w-4" /> {saving ? 'Saving...' : editingId ? 'Update template' : 'Create template'}
          </button>
        </form>
      </div>
    </div>
  );
}
