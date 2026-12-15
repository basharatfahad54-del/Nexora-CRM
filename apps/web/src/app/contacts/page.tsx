'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

type CompanyOption = { id: string; name: string };

type Contact = {
  id: string;
  firstName: string;
  lastName: string;
  email?: string | null;
  phone?: string | null;
  jobTitle?: string | null;
  company?: { id: string; name: string } | null;
  owner?: { id: string; name: string } | null;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
  archivedAt?: string | null;
};

type ContactListResponse = {
  success: boolean;
  data: Contact[];
  meta?: { total: number; page: number; pageSize: number };
};

type ContactFormState = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  jobTitle: string;
  companyId: string;
  notes: string;
};

const emptyForm: ContactFormState = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  jobTitle: '',
  companyId: '',
  notes: '',
};

export default function ContactsPage() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [companies, setCompanies] = useState<CompanyOption[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [companyFilter, setCompanyFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<ContactFormState>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);

  const loadCompanies = useCallback(async () => {
    try {
      const res = await apiFetch<{ success: boolean; data: CompanyOption[] }>('/companies?pageSize=100');
      setCompanies(res.data.map((c) => ({ id: c.id, name: c.name })));
    } catch {
      // Company list is optional for the contact form; contact loading reports its own errors.
    }
  }, []);

  const load = useCallback(
    async (query = '') => {
      setLoading(true);
      setError('');
      try {
        const params = new URLSearchParams();
        if (query) params.set('search', query);
        if (companyFilter) params.set('companyId', companyFilter);
        const res = await apiFetch<ContactListResponse>(`/contacts?${params.toString()}`);
        setContacts(res.data);
        setTotal(res.meta?.total ?? res.data.length);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load contacts');
      } finally {
        setLoading(false);
      }
    },
    [companyFilter],
  );

  useEffect(() => {
    void load(search);
  }, [search, load]);

  useEffect(() => {
    void loadCompanies();
  }, [loadCompanies]);

  function startCreate() {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  }

  function startEdit(contact: Contact) {
    setEditingId(contact.id);
    setForm({
      firstName: contact.firstName,
      lastName: contact.lastName,
      email: contact.email ?? '',
      phone: contact.phone ?? '',
      jobTitle: contact.jobTitle ?? '',
      companyId: contact.company?.id ?? '',
      notes: contact.notes ?? '',
    });
    setShowForm(true);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      if (editingId) {
        await apiFetch(`/contacts/${editingId}`, { method: 'PATCH', body: JSON.stringify(form) });
        setNotice('Contact updated');
      } else {
        await apiFetch('/contacts', { method: 'POST', body: JSON.stringify(form) });
        setNotice('Contact created');
      }
      setShowForm(false);
      await load(search);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    }
  }

  async function archive(id: string) {
    try {
      await apiFetch(`/contacts/${id}/archive`, { method: 'POST' });
      setNotice('Contact archived');
      await load(search);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Archive failed');
    }
  }

  async function restore(id: string) {
    try {
      await apiFetch(`/contacts/${id}/restore`, { method: 'POST' });
      setNotice('Contact restored');
      await load(search);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Restore failed');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Contacts</h1>
          <p className="mt-1 text-xs text-muted">Contact records and company links</p>
        </div>
        <button className="btn-primary" onClick={startCreate} type="button">
          New contact
        </button>
      </div>

      <div className="flex flex-wrap gap-3">
        <input
          className="input"
          placeholder="Search contacts"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select className="input w-56" value={companyFilter} onChange={(e) => setCompanyFilter(e.target.value)}>
          <option value="">All companies</option>
          {companies.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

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

      {loading && <div className="card p-6 text-sm text-muted">Loading contacts...</div>}

      {!loading && contacts.length === 0 && <div className="card p-6 text-sm text-muted">No contacts found.</div>}

      {!loading && contacts.length > 0 && (
        <div className="card overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface text-xs uppercase text-muted">
              <tr>
                <th className="px-4 py-2">Name</th>
                <th className="px-4 py-2">Email</th>
                <th className="px-4 py-2">Company</th>
                <th className="px-4 py-2">Created</th>
                <th className="px-4 py-2" aria-label="actions" />
              </tr>
            </thead>
            <tbody>
              {contacts.map((c) => (
                <tr key={c.id} className="border-t border-line">
                  <td className="px-4 py-2">{c.firstName} {c.lastName}</td>
                  <td className="px-4 py-2">{c.email || '—'}</td>
                  <td className="px-4 py-2">{c.company?.name || 'Unassigned'}</td>
                  <td className="px-4 py-2">{new Date(c.createdAt).toLocaleDateString()}</td>
                  <td className="px-4 py-2 text-right">
                    <button className="text-xs text-brand hover:underline" onClick={() => startEdit(c)} type="button">
                      Edit
                    </button>
                    {' '}
                    {c.archivedAt ? (
                      <button className="text-xs text-brand hover:underline" onClick={() => restore(c.id)} type="button">
                        Restore
                      </button>
                    ) : (
                      <button className="text-xs text-danger hover:underline" onClick={() => archive(c.id)} type="button">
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
          <h2 className="mb-4 text-base font-semibold">{editingId ? 'Edit contact' : 'New contact'}</h2>
          <form className="grid gap-4 sm:grid-cols-2" onSubmit={onSubmit}>
            <div>
              <label className="label" htmlFor="contact-first">First name</label>
              <input id="contact-first" className="input" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} required />
            </div>
            <div>
              <label className="label" htmlFor="contact-last">Last name</label>
              <input id="contact-last" className="input" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} required />
            </div>
            <div>
              <label className="label" htmlFor="contact-email">Email</label>
              <input id="contact-email" className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor="contact-phone">Phone</label>
              <input id="contact-phone" className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor="contact-job">Job title</label>
              <input id="contact-job" className="input" value={form.jobTitle} onChange={(e) => setForm({ ...form, jobTitle: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor="contact-company">Company</label>
              <select id="contact-company" className="input" value={form.companyId} onChange={(e) => setForm({ ...form, companyId: e.target.value })}>
                <option value="">Unassigned</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="contact-notes">Notes</label>
              <input id="contact-notes" className="input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
            <div className="flex gap-2 sm:col-span-2">
              <button className="btn-primary" type="submit">{editingId ? 'Save changes' : 'Create contact'}</button>
              <button className="btn-secondary" type="button" onClick={() => setShowForm(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
