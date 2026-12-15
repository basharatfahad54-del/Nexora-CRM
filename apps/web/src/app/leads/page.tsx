'use client'

import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

type Lead = {
  id: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  companyName?: string | null;
  source?: string | null;
  status?: string | null;
  priority?: string | null;
  assignedTo?: { id: string; name: string } | null;
  company?: { id: string; name: string } | null;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
  archivedAt?: string | null;
};

type LeadListResponse = {
  success: boolean;
  data: Lead[];
  meta?: { total: number; page: number; pageSize: number };
};

type LeadFormState = {
  name: string;
  email: string;
  phone: string;
  companyName: string;
  source: string;
  status: string;
  priority: string;
  notes: string;
  assignedToId: string;
};

const emptyForm: LeadFormState = {
  name: '',
  email: '',
  phone: '',
  companyName: '',
  source: 'MANUAL',
  status: 'NEW',
  priority: 'MEDIUM',
  notes: '',
  assignedToId: '',
};

export default function LeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<LeadFormState>(emptyForm);
  const [assignedOptions, setAssignedOptions] = useState<{ id: string; name: string }[]>([]);

  const load = useCallback(async (searchQuery = '') => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (searchQuery) params.set('search', searchQuery);
      const res = await apiFetch<LeadListResponse>(`/leads?${params.toString()}`);
      setLeads(res.data);
      setTotal(res.meta?.total ?? res.data.length);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load leads');
    } finally {
      setLoading(false);
    }
  }, []);

  // Load assignee options for the form
  const loadAssignedOptions = useCallback(async () => {
    try {
      const res = await apiFetch<{ success: boolean; data: { id: string; name: string }[] }>('/auth/me');
      setAssignedOptions(res.data.map((u: any) => ({ id: u.id, name: u.name })));
    } catch {
      setAssignedOptions([]);
    }
  }, []);

  useEffect(() => {
    void loadAssignedOptions();
  }, [loadAssignedOptions]);

  useEffect(() => {
    void load(search);
  }, [search, load]);

  function startCreate() {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  }

  function startEdit(lead: Lead) {
    setEditingId(lead.id);
    setForm({
      name: lead.name,
      email: lead.email ?? '',
      phone: lead.phone ?? '',
      companyName: lead.companyName ?? '',
      source: lead.source ?? 'MANUAL',
      status: lead.status ?? 'NEW',
      priority: lead.priority ?? 'MEDIUM',
      notes: lead.notes ?? '',
      assignedToId: lead.assignedTo?.id ?? '',
    });
    setShowForm(true);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      if (editingId) {
        await apiFetch(`/leads/${editingId}`, { method: 'PATCH', body: JSON.stringify(form) });
        setNotice('Lead updated');
      } else {
        await apiFetch('/leads', { method: 'POST', body: JSON.stringify(form) });
        setNotice('Lead created');
      }
      setShowForm(false);
      await load(search);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    }
  }

  async function archive(id: string) {
    try {
      await apiFetch(`/leads/${id}/archive`, { method: 'POST' });
      setNotice('Lead archived');
      await load(search);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Archive failed');
    }
  }

  async function restore(id: string) {
    try {
      await apiFetch(`/leads/${id}/restore`, { method: 'POST' });
      setNotice('Lead restored');
      await load(search);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Restore failed');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Leads</h1>
          <p className="mt-1 text-xs text-muted">Sales leads and qualification tracking</p>
        </div>
        <button className="btn-primary" onClick={startCreate} type="button">
          New lead
        </button>
      </div>

      <input
        className="input"
        placeholder="Search leads"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {error && (
        <div className="rounded-md bg-danger/10 px-3 py-2 text-xs text-danger" role="alert">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-md bg-success/10 px-3 py-2 text-xs text-success" role="status">
          {notice}
        </div>
      )}

      {loading && <div className="card p-6 text-sm text-muted">Loading leads...</div>}

      {!loading && leads.length === 0 && <div className="card p-6 text-sm text-muted">No leads found.</div>}

      {!loading && leads.length > 0 && (
        <div className="card overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface text-xs uppercase text-muted">
              <tr>
                <th className="px-4 py-2">Name</th>
                <th className="px-4 py-2">Email</th>
                <th className="px-4 py-2">Company</th>
                <th className="px-4 py-2">Status</th>
                <th className="px-4 py-2" aria-label="actions" />
              </tr>
            </thead>
            <tbody>
              {leads.map((l) => (
                <tr key={l.id} className="border-t border-line">
                  <td className="px-4 py-2">{l.name}</td>
                  <td className="px-4 py-2">{l.email || '—'}</td>
                  <td className="px-4 py-2">{l.company?.name || 'Unassigned'}</td>
                  <td className="px-4 py-2">
                    <span className={l.archivedAt ? 'text-muted' : 'text-brand'}>
                      {l.status || '—'}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-right">
                    <button className="text-xs text-brand hover:underline" onClick={() => startEdit(l)} type="button">
                      Edit
                    </button>
                    {' '}
                    {l.archivedAt ? (
                      <button className="text-xs text-brand hover:underline" onClick={() => restore(l.id)} type="button">
                        Restore
                      </button>
                    ) : (
                      <button className="text-xs text-danger hover:underline" onClick={() => archive(l.id)} type="button">
                        Archive
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showForm && (
        <div className="card p-6">
          <h2 className="mb-4 text-base font-semibold">{editingId ? 'Edit lead' : 'New lead'}</h2>
          <form className="grid gap-4 sm:grid-cols-2" onSubmit={onSubmit}>
            <div>
              <label className="label" htmlFor="lead-name">Name</label>
              <input id="lead-name" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div>
              <label className="label" htmlFor="lead-email">Email</label>
              <input id="lead-email" className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor="lead-phone">Phone</label>
              <input id="lead-phone" className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor="lead-company">Company name</label>
              <input id="lead-company" className="input" value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor="lead-source">Source</label>
              <select id="lead-source" className="input" value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })}>
                <option value="MANUAL">Manual</option>
                <option value="WEBSITE">Website</option>
                <option value="REFERRAL">Referral</option>
                <option value="SOCIAL_MEDIA">Social Media</option>
                <option value="CAMPAIGN">Campaign</option>
                <option value="IMPORT">Import</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="lead-status">Status</label>
              <select id="lead-status" className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="NEW">New</option>
                <option value="CONTACTED">Contacted</option>
                <option value="QUALIFIED">Qualified</option>
                <option value="CONVERTED">Converted</option>
                <option value="LOST">Lost</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="lead-priority">Priority</label>
              <select id="lead-priority" className="input" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="lead-notes">Notes</label>
              <input id="lead-notes" className="input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor="lead-assigned">Assigned to</label>
              <select id="lead-assigned" className="input" value={form.assignedToId} onChange={(e) => setForm({ ...form, assignedToId: e.target.value })}>
                <option value="">Unassigned</option>
                {assignedOptions.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
            </div>
            <div className="flex gap-2 sm:col-span-2">
              <button className="btn-primary" type="submit">{editingId ? 'Save changes' : 'Create lead'}</button>
              <button className="btn-secondary" type="button" onClick={() => setShowForm(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}