'use client';
import { useCallback, useEffect, useState } from 'react';
import { Plus, Search, Pencil, Archive, RotateCcw, X, Building2 } from 'lucide-react';
import Link from 'next/link';
import { apiFetch, relativeTime, isUnauthorizedError } from '@/lib/api';
type Company = { id:string; name:string; website?:string|null; industry?:string|null; phone?:string|null; address?:string|null; notes?:string|null; createdAt:string; archivedAt?:string|null };
type ListRes = { success:boolean; data: Company[]; meta?: { total:number } };
const empty = { name:'', website:'', industry:'', phone:'', address:'', notes:'' };
export default function CompaniesPage() {
  const [items, setItems] = useState<Company[]>([]); const [search, setSearch] = useState(''); const [loading, setLoading] = useState(true);
  const [error, setError] = useState(''); const [notice, setNotice] = useState(''); const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(empty); const [editingId, setEditingId] = useState<string|null>(null);
  const load = useCallback(async (q='') => { setLoading(true); setError(''); try { const p = new URLSearchParams(); if(q) p.set('search', q); const res = await apiFetch<ListRes>('/companies?' + p.toString()); setItems(res.data); } catch (err) { setItems([]); if (!isUnauthorizedError(err)) setError(err instanceof Error ? err.message : 'Unable to load companies.'); } finally { setLoading(false); } }, []);
  useEffect(()=>{ void load(search); }, [search, load]);
  function startCreate(){ setEditingId(null); setForm(empty); setShowForm(true); }
  function startEdit(c: Company){ setEditingId(c.id); setForm({ name:c.name, website:c.website||'', industry:c.industry||'', phone:c.phone||'', address:c.address||'', notes:c.notes||'' }); setShowForm(true); }
  async function onSubmit(e: React.FormEvent){ e.preventDefault(); setError(''); setNotice(''); try { if(editingId){ await apiFetch('/companies/'+editingId,{method:'PATCH', body: JSON.stringify(form)}); setNotice('Company updated.'); } else { await apiFetch('/companies',{method:'POST', body: JSON.stringify(form)}); setNotice('Company created.'); } setShowForm(false); await load(search); } catch(err){ setError(err instanceof Error? err.message:'Save failed. Sign in to manage companies.'); } }
  async function archive(id:string){ if(!confirm('Archive this company?')) return; try{ await apiFetch('/companies/'+id+'/archive',{method:'POST'}); setNotice('Company archived.'); await load(search);} catch(err){ setError(err instanceof Error?err.message:'Action failed'); } }
  async function restore(id:string){ try{ await apiFetch('/companies/'+id+'/restore',{method:'POST'}); setNotice('Company restored.'); await load(search);} catch(err){ setError(err instanceof Error?err.message:'Action failed'); } }
  const filtered = items.filter(c => !search || c.name.toLowerCase().includes(search.toLowerCase()) || (c.industry||'').toLowerCase().includes(search.toLowerCase()));
  return (
    <div className="space-y-5">
      <div className="page-header"><div><p className="text-[12px] font-medium uppercase tracking-[0.16em] text-cyan-300/80">CRM</p><h1 className="page-title mt-1">Companies</h1><p className="page-sub">Manage accounts and organization records.</p></div><button className="btn-primary" onClick={startCreate}><Plus className="h-4 w-4" />New company</button></div>
      <div className="card p-4"><div className="flex flex-col gap-3 md:flex-row md:items-center"><div className="relative flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" /><input className="input pl-9" placeholder="Search companies..." value={search} onChange={e=>setSearch(e.target.value)} /></div><div className="text-[12px] text-slate-400">{filtered.length} companies</div></div></div>
      {error && <div className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-[13px] text-rose-200">{error}</div>}
      {notice && <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-[13px] text-emerald-200">{notice}</div>}
      <div className="card overflow-hidden">
        {loading ? <div className="p-6 space-y-3">{[1,2,3,4].map(i=><div key={i} className="skeleton h-10 w-full" />)}</div> : filtered.length === 0 ? (
          <div className="px-6 py-14 text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-cyan-400/10 text-cyan-300 ring-1 ring-cyan-400/20"><Building2 className="h-5 w-5" /></div><h3 className="mt-4 text-[15px] font-semibold text-white">No companies found</h3><p className="mt-1 text-[13px] text-slate-400">Add a company to link contacts and deals.</p><button className="btn-primary mt-4" onClick={startCreate}><Plus className="h-4 w-4" />New company</button></div>
        ) : (
          <div className="table-wrap"><table className="table"><thead><tr><th>Company</th><th>Industry</th><th>Website</th><th>Phone</th><th>Created</th><th className="text-right">Actions</th></tr></thead><tbody>
            {filtered.map(c => (
              <tr key={c.id} className={c.archivedAt ? 'opacity-60':''}>
                <td><div className="flex items-center gap-3"><div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-400/10 text-blue-300 ring-1 ring-blue-400/20"><Building2 className="h-4 w-4" /></div><Link className="font-medium text-white hover:text-cyan-200" href={`/companies/${c.id}`}>{c.name}</Link></div></td>
                <td className="text-slate-300">{c.industry || '-'}</td>
                <td className="text-slate-400">{c.website ? <a className="text-cyan-300 hover:underline" href={c.website} target="_blank" rel="noreferrer">{c.website.replace(/^https?:\/\//,'')}</a> : '-'}</td>
                <td className="text-slate-400">{c.phone || '-'}</td>
                <td className="text-slate-400">{relativeTime(c.createdAt)}</td>
                <td><div className="flex justify-end gap-1"><button className="btn-ghost h-8 w-8 p-0" onClick={()=>startEdit(c)} aria-label="Edit"><Pencil className="h-3.5 w-3.5" /></button>{c.archivedAt ? <button className="btn-ghost h-8 w-8 p-0" onClick={()=>restore(c.id)} aria-label="Restore"><RotateCcw className="h-3.5 w-3.5" /></button> : <button className="btn-ghost h-8 w-8 p-0 text-rose-300 hover:text-rose-200" onClick={()=>archive(c.id)} aria-label="Archive"><Archive className="h-3.5 w-3.5" /></button>}</div></td>
              </tr>
            ))}
          </tbody></table></div>
        )}
      </div>
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4"><div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={()=>setShowForm(false)} />
          <div className="relative w-full max-w-2xl rounded-2xl border border-white/10 bg-[#0c121b]/95 p-6 shadow-2xl">
            <div className="mb-5 flex items-start justify-between"><div><h2 className="text-[18px] font-semibold text-white">{editingId?'Edit company':'Create company'}</h2><p className="mt-1 text-[13px] text-slate-400">Store account details used across contacts and deals.</p></div><button className="btn-ghost h-8 w-8 p-0" onClick={()=>setShowForm(false)}><X className="h-4 w-4" /></button></div>
            <form className="grid gap-4 sm:grid-cols-2" onSubmit={onSubmit}>
              <div className="sm:col-span-2"><label className="label">Company name *</label><input className="input" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required /></div>
              <div><label className="label">Industry</label><input className="input" value={form.industry} onChange={e=>setForm({...form,industry:e.target.value})} /></div>
              <div><label className="label">Website</label><input className="input" value={form.website} onChange={e=>setForm({...form,website:e.target.value})} placeholder="https://" /></div>
              <div><label className="label">Phone</label><input className="input" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} /></div>
              <div><label className="label">Address</label><input className="input" value={form.address} onChange={e=>setForm({...form,address:e.target.value})} /></div>
              <div className="sm:col-span-2"><label className="label">Notes</label><textarea className="input min-h-[88px] py-2" value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})} /></div>
              <div className="sm:col-span-2 flex justify-end gap-2 pt-2"><button type="button" className="btn-secondary" onClick={()=>setShowForm(false)}>Cancel</button><button type="submit" className="btn-primary">{editingId?'Save changes':'Create company'}</button></div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
