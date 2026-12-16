'use client';

import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Plus, Search, Pencil, Archive, RotateCcw, X } from 'lucide-react';
import { apiFetch, relativeTime, initials, isUnauthorizedError } from '@/lib/api';

type Lead = { id: string; name: string; email?: string|null; phone?: string|null; companyName?: string|null; source?: string|null; status?: string|null; priority?: string|null; company?: {id:string;name:string}|null; notes?: string|null; createdAt:string; archivedAt?: string|null; };
type ListRes = { success:boolean; data: Lead[]; meta?: { total:number } };

const empty = { name:'', email:'', phone:'', companyName:'', source:'MANUAL', status:'NEW', priority:'MEDIUM', notes:'' };
function badge(status?: string|null) {
  const s = (status||'').toUpperCase();
  const m: Record<string,string> = { NEW:'badge-cyan', CONTACTED:'badge-blue', QUALIFIED:'badge-green', CONVERTED:'badge-green', LOST:'badge-rose' };
  return <span className={`badge ${m[s]||'badge-gray'}`}>{s||'UNKNOWN'}</span>;
}
function priorityBadge(p?: string|null) {
  const s=(p||'').toUpperCase();
  const m: Record<string,string>={HIGH:'text-rose-300', MEDIUM:'text-amber-300', LOW:'text-slate-400'};
  return <span className={`text-[12px] font-medium ${m[s]||'text-slate-400'}`}>{s||'-'}</span>;
}

export default function LeadsPage() {
  const searchParams = useSearchParams();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string|null>(null);
  const [form, setForm] = useState(empty);

  const load = useCallback(async (q='') => {
    setLoading(true); setError('');
    try {
      const params = new URLSearchParams();
      if (q) params.set('search', q);
      const res = await apiFetch<ListRes>('/leads?' + params.toString());
      setLeads(res.data);
    } catch (err) {
      setLeads([]);
      if (!isUnauthorizedError(err)) setError(err instanceof Error ? err.message : 'Unable to load leads.');
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(search); }, [search, load]);
  useEffect(() => { if (searchParams.get('new') === '1') { setEditingId(null); setForm(empty); setShowForm(true); } }, [searchParams]);

  const filtered = leads.filter(l => !statusFilter || (l.status||'').toUpperCase() === statusFilter);
  function startCreate() { setEditingId(null); setForm(empty); setShowForm(true); }
  function startEdit(l: Lead) { setEditingId(l.id); setForm({ name:l.name, email:l.email||'', phone:l.phone||'', companyName:l.companyName||l.company?.name||'', source:l.source||'MANUAL', status:l.status||'NEW', priority:l.priority||'MEDIUM', notes:l.notes||'' }); setShowForm(true); }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault(); setError(''); setNotice('');
    try {
      if (editingId) { await apiFetch('/leads/' + editingId, { method:'PATCH', body: JSON.stringify(form) }); setNotice('Lead updated.'); }
      else { await apiFetch('/leads', { method:'POST', body: JSON.stringify(form) }); setNotice('Lead created.'); }
      setShowForm(false); await load(search);
    } catch (err) { setError(err instanceof Error ? err.message : 'Save failed. Sign in to manage leads.'); }
  }
  async function archive(id: string) {
    if (!confirm('Archive this lead?')) return;
    try { await apiFetch('/leads/' + id + '/archive', { method:'POST' }); setNotice('Lead archived.'); await load(search); } catch (err) { setError(err instanceof Error ? err.message : 'Action failed'); }
  }
  async function restore(id: string) {
    try { await apiFetch('/leads/' + id + '/restore', { method:'POST' }); setNotice('Lead restored.'); await load(search); } catch (err) { setError(err instanceof Error ? err.message : 'Action failed'); }
  }

  return (
    <div className="space-y-5">
      <div className="page-header">
        <div>
          <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-cyan-300/80">CRM</p>
          <h1 className="page-title mt-1">Leads</h1>
          <p className="page-sub">Capture, qualify, and convert prospects.</p>
        </div>
        <button className="btn-primary" onClick={startCreate}><Plus className="h-4 w-4" />New lead</button>
      </div>

      <div className="card p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input className="input pl-9" placeholder="Search leads by name, email, company..." value={search} onChange={(e)=>setSearch(e.target.value)} />
          </div>
          <select className="input md:w-44" value={statusFilter} onChange={(e)=>setStatusFilter(e.target.value)}>
            <option value="">All statuses</option>
            <option value="NEW">New</option><option value="CONTACTED">Contacted</option><option value="QUALIFIED">Qualified</option><option value="CONVERTED">Converted</option><option value="LOST">Lost</option>
          </select>
          <div className="text-[12px] text-slate-400">{filtered.length} result{filtered.length===1?'':'s'}</div>
        </div>
      </div>

      {error && <div className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-[13px] text-rose-200">{error}</div>}
      {notice && <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-[13px] text-emerald-200">{notice}</div>}

      <div className="card overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">{[1,2,3,4].map(i=><div key={i} className="skeleton h-10 w-full" />)}</div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-cyan-400/10 text-cyan-300 ring-1 ring-cyan-400/20"><TargetIcon /></div>
            <h3 className="mt-4 text-[15px] font-semibold text-white">No leads found</h3>
            <p className="mt-1 text-[13px] text-slate-400">Create your first lead to start building pipeline.</p>
            <button className="btn-primary mt-4" onClick={startCreate}><Plus className="h-4 w-4" />New lead</button>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Lead</th><th>Company</th><th>Status</th><th>Priority</th><th>Source</th><th>Created</th><th className="text-right">Actions</th></tr></thead>
              <tbody>
                {filtered.map((l) => (
                  <tr key={l.id} className={l.archivedAt ? 'opacity-60' : ''}>
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400/20 to-blue-500/20 text-[10px] font-semibold text-cyan-100 ring-1 ring-white/10">{initials(l.name)}</div>
                        <div><div className="font-medium text-white">{l.name}</div><div className="text-[11px] text-slate-500">{l.email || 'No email'}</div></div>
                      </div>
                    </td>
                    <td className="text-slate-300">{l.companyName || l.company?.name || '-'}</td>
                    <td>{badge(l.status)}</td>
                    <td>{priorityBadge(l.priority)}</td>
                    <td className="text-slate-400">{(l.source||'-').replaceAll('_',' ')}</td>
                    <td className="text-slate-400">{relativeTime(l.createdAt)}</td>
                    <td>
                      <div className="flex justify-end gap-1">
                        <button className="btn-ghost h-8 w-8 p-0" onClick={() => startEdit(l)} aria-label="Edit"><Pencil className="h-3.5 w-3.5" /></button>
                        {l.archivedAt ? (
                          <button className="btn-ghost h-8 w-8 p-0" onClick={() => restore(l.id)} aria-label="Restore"><RotateCcw className="h-3.5 w-3.5" /></button>
                        ) : (
                          <button className="btn-ghost h-8 w-8 p-0 text-rose-300 hover:text-rose-200" onClick={() => archive(l.id)} aria-label="Archive"><Archive className="h-3.5 w-3.5" /></button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={()=>setShowForm(false)} />
          <div className="relative w-full max-w-2xl rounded-2xl border border-white/10 bg-[#0c121b]/95 p-6 shadow-2xl">
            <div className="mb-5 flex items-start justify-between">
              <div><h2 className="text-[18px] font-semibold text-white">{editingId ? 'Edit lead' : 'Create new lead'}</h2><p className="mt-1 text-[13px] text-slate-400">Keep lead details accurate for better conversion tracking.</p></div>
              <button className="btn-ghost h-8 w-8 p-0" onClick={()=>setShowForm(false)} aria-label="Close"><X className="h-4 w-4" /></button>
            </div>
            <form className="grid gap-4 sm:grid-cols-2" onSubmit={onSubmit}>
              <div className="sm:col-span-2"><label className="label" htmlFor="name">Full name *</label><input id="name" className="input" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required placeholder="e.g. Sarah Chen" /></div>
              <div><label className="label" htmlFor="email">Email</label><input id="email" className="input" type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} placeholder="name@company.com" /></div>
              <div><label className="label" htmlFor="phone">Phone</label><input id="phone" className="input" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} placeholder="+1 555 000 0000" /></div>
              <div><label className="label" htmlFor="company">Company</label><input id="company" className="input" value={form.companyName} onChange={e=>setForm({...form,companyName:e.target.value})} placeholder="Company name" /></div>
              <div><label className="label" htmlFor="source">Source</label><select id="source" className="input" value={form.source} onChange={e=>setForm({...form,source:e.target.value})}><option value="MANUAL">Manual</option><option value="WEBSITE">Website</option><option value="REFERRAL">Referral</option><option value="SOCIAL_MEDIA">Social Media</option><option value="CAMPAIGN">Campaign</option><option value="IMPORT">Import</option><option value="OTHER">Other</option></select></div>
              <div><label className="label" htmlFor="status">Status</label><select id="status" className="input" value={form.status} onChange={e=>setForm({...form,status:e.target.value})}><option value="NEW">New</option><option value="CONTACTED">Contacted</option><option value="QUALIFIED">Qualified</option><option value="CONVERTED">Converted</option><option value="LOST">Lost</option></select></div>
              <div><label className="label" htmlFor="priority">Priority</label><select id="priority" className="input" value={form.priority} onChange={e=>setForm({...form,priority:e.target.value})}><option value="LOW">Low</option><option value="MEDIUM">Medium</option><option value="HIGH">High</option></select></div>
              <div className="sm:col-span-2"><label className="label" htmlFor="notes">Notes</label><textarea id="notes" className="input min-h-[88px] py-2" value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})} placeholder="Context, next step, or qualification notes..." /></div>
              <div className="sm:col-span-2 flex items-center justify-end gap-2 pt-2">
                <button type="button" className="btn-secondary" onClick={()=>setShowForm(false)}>Cancel</button>
                <button type="submit" className="btn-primary">{editingId ? 'Save changes' : 'Create lead'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function TargetIcon() { return <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="3"/><path d="M12 2v3M22 12h-3M12 22v-3M2 12h3"/></svg>; }
