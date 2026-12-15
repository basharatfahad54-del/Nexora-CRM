'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

type Company = {
  id: string;
  name: string;
  website?: string | null;
  industry?: string | null;
  phone?: string | null;
  address?: string | null;
  notes?: string | null;
  owner?: { id: string; name: string } | null;
  createdAt: string;
  updatedAt: string;
  archivedAt?: string | null;
};

type CompanyListResponse = {
  success: boolean;
  data: Company[];
  meta?: { total: number; page: number; pageSize: number };
};

type CompanyFormState = {
  name: string;
  website: string;
  industry: string;
  phone: string;
  address: string;
  notes: string;
};

const emptyForm: CompanyFormState = { name: '', website: '', industry: '', phone: '', address: '', notes: '' };

export default function CompaniesPage() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<CompanyFormState>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);

  const load = useCallback(async (query = '') => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (query) params.set('search', query);
      const res = await apiFetch<CompanyListResponse>(`/companies?${params.toString()}`);
      setCompanies(res.data);
      setTotal(res.meta?.total ?? res.data.length);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load companies');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(search);
  }, [search, load]);

  function startCreate() {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  }

  function startEdit(company: Company) {
    setEditingId(company.id);
    setForm({
      name: company.name,
      website: company.website ?? '',
      industry: company.industry ?? '',
      phone: company.phone ?? '',
      address: company.address ?? '',
      notes: company.notes ?? '',
    });
    setShowForm(true);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      if (editingId) {
        await apiFetch(`/companies/${editingId}`, { method: 'PATCH', body: JSON.stringify(form) });
        setNotice('Company updated');
      } else {
        await apiFetch('/companies', { method: 'POST', body: JSON.stringify(form) });
        setNotice('Company created');
      }
      setShowForm(false);
      setForm(emptyForm);
      await load(search);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    }
  }

  async function archive(id: string) {
    try {
      await apiFetch(`/companies/${id}/archive`, { method: 'POST' });
      setNotice('Company archived');
      await load(search);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Archive failed');
    }
  }

  async function restore(id: string) {
    try {
      await apiFetch(`/companies/${id}/restore`, { method: 'POST' });
      setNotice('Company restored');
      await load(search);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Restore failed');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Companies</h1>
          <p className="mt-1 text-xs text-muted">Company records and their relationships</p>
        </div>
        <button className="btn-primary" onClick={startCreate} type="button">
          New company
        </button>
      </div>

      <input
        className="input"
        placeholder="Search companies"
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

      {loading && <div className="card p-6 text-sm text-muted">Loading companies...</div>}

      {!loading && companies.length === 0 && (
        <div className="card p-6 text-sm text-muted">No companies found.</div>
      )}

      {!loading && companies.length > 0 && (
        <div className="card overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface text-xs uppercase text-muted">
              <tr>
                <th className="px-4 py-2">Name</th>
                <th className="px-4 py-2">Industry</th>
                <th className="px-4 py-2">Owner</th>
                <th className="px-4 py-2">Created</th>
                <th className="px-4 py-2" aria-label="actions" />
              </tr>
            </thead>
            <tbody>
              {companies.map((c) => (
                <tr key={c.id} className="border-t border-line">
                  <td className="px-4 py-2">{c.name}</td>
                  <td className="px-4 py-2">{c.industry || '—'}</td>
                  <td className="px-4 py-2">{c.owner?.name || 'Unassigned'}</td>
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
          <h2 className="mb-4 text-base font-semibold">{editingId ? 'Edit company' : 'New company'}</h2>
          <form className="grid gap-4 sm:grid-cols-2" onSubmit={onSubmit}>
            <div>
              <label className="label" htmlFor="company-name">Name</label>
              <input id="company-name" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div>
              <label className="label" htmlFor="company-industry">Industry</label>
              <input id="company-industry" className="input" value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor="company-website">Website</label>
              <input id="company-website" className="input" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor="company-phone">Phone</label>
              <input id="company-phone" className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor="company-address">Address</label>
              <input id="company-address" className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor="company-notes">Notes</label>
              <input id="company-notes" className="input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
            <div className="flex gap-2 sm:col-span-2">
              <button className="btn-primary" type="submit">{editingId ? 'Save changes' : 'Create company'}</button>
              <button className="btn-secondary" type="button" onClick={() => setShowForm(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
