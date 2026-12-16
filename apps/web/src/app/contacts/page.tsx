'use client';
import { useCallback, useEffect, useState } from 'react';
import { Plus, Search, Pencil, Archive, RotateCcw, X, Users } from 'lucide-react';
import { apiFetch, relativeTime, initials, isUnauthorizedError } from '@/lib/api';
type Contact = { id:string; firstName:string; lastName:string; email?:string|null; phone?:string|null; jobTitle?:string|null; company?:{id:string;name:string}|null; createdAt:string; archivedAt?:string|null; };
type ListRes = { success:boolean; data: Contact[]; meta?:{total:number} };
const empty = { firstName:'', lastName:'', email:'', phone:'', jobTitle:'', companyId:'', notes:'' };
export default function ContactsPage() {
  const [items,setItems]=useState<Contact[]>([]); const [search,setSearch]=useState(''); const [loading,setLoading]=useState(true);
  const [error,setError]=useState(''); const [notice,setNotice]=useState(''); const [showForm,setShowForm]=useState(false);
  const [form,setForm]=useState(empty); const [editingId,setEditingId]=useState<string|null>(null);
  const load = useCallback(async (q='') => { setLoading(true); setError(''); try { const p=new URLSearchParams(); if(q) p.set('search',q); const res=await apiFetch<ListRes>('/contacts?'+p.toString()); setItems(res.data); } catch (err) { setItems([]); if (!isUnauthorizedError(err)) setError(err instanceof Error ? err.message : 'Unable to load contacts.'); } finally { setLoading(false); } }, []);
  useEffect(()=>{ void load(search); }, [search, load]);
  function startCreate(){ setEditingId(null); setForm(empty); setShowForm(true); }
  function startEdit(c:Contact){ setEditingId(c.id); setForm({ firstName:c.firstName, lastName:c.lastName, email:c.email||'', phone:c.phone||'', jobTitle:c.jobTitle||'', companyId:c.company?.id||'', notes:'' }); setShowForm(true); }
  async function onSubmit(e:React.FormEvent){ e.preventDefault(); setError(''); setNotice(''); try { const payload:any = {...form}; if(!payload.companyId) delete payload.companyId; if(editingId){ await apiFetch('/contacts/'+editingId,{method:'PATCH', body:JSON.stringify(payload)}); setNotice('Contact updated.'); } else { await apiFetch('/contacts',{method:'POST', body:JSON.stringify(payload)}); setNotice('Contact created.'); } setShowForm(false); await load(search); } catch(err){ setError(err instanceof Error?err.message:'Save failed. Sign in to manage contacts.'); } }
  async function archive(id:string){ if(!confirm('Archive this contact?')) return; try{ await apiFetch('/contacts/'+id+'/archive',{method:'POST'}); setNotice('Contact archived.'); await load(search);} catch(err){ setError(err instanceof Error?err.message:'Action failed'); } }
  async function restore(id:string){ try{ await apiFetch('/contacts/'+id+'/restore',{method:'POST'}); setNotice('Contact restored.'); await load(search);} catch(err){ setError(err instanceof Error?err.message:'Action failed'); } }
  const filtered = items.filter(c => { const n=(c.firstName+' '+c.lastName).toLowerCase(); const q=search.toLowerCase(); return !q || n.includes(q) || (c.email||'').toLowerCase().includes(q) || (c.company?.name||'').toLowerCase().includes(q); });
  return (
    <div className="space-y-5">
      <div className="page-header"><div><p className="text-[12px] font-medium uppercase tracking-[0.16em] text-cyan-300/80">CRM</p><h1 className="page-title mt-1">Contacts</h1><p className="page-sub">People you do business with.</p></div><button className="btn-primary" onClick={startCreate}><Plus className="h-4 w-4" />New contact</button></div>
      <div className="card p-4"><div className="flex flex-col gap-3 md:flex-row md:items-center"><div className="relative flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" /><input className="input pl-9" placeholder="Search contacts..." value={search} onChange={e=>setSearch(e.target.value)} /></div><div className="text-[12px] text-slate-400">{filtered.length} contacts</div></div></div>
      {error && <div className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-[13px] text-rose-200">{error}</div>}
      {notice && <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-[13px] text-emerald-200">{notice}</div>}
      <div className="card overflow-hidden">
        {loading ? <div className="p-6 space-y-3">{[1,2,3,4].map(i=><div key={i} className="skeleton h-10 w-full" />)}</div> : filtered.length===0 ? (
          <div className="px-6 py-14 text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-cyan-400/10 text-cyan-300 ring-1 ring-cyan-400/20"><Users className="h-5 w-5" /></div><h3 className="mt-4 text-[15px] font-semibold text-white">No contacts found</h3><p className="mt-1 text-[13px] text-slate-400">Add contacts to track relationships and deals.</p><button className="btn-primary mt-4" onClick={startCreate}><Plus className="h-4 w-4" />New contact</button></div>
        ) : (
          <div className="table-wrap"><table className="table"><thead><tr><th>Name</th><th>Company</th><th>Email</th><th>Phone</th><th>Created</th><th className="text-right">Actions</th></tr></thead><tbody>
            {filtered.map(c => { const name=c.firstName+' '+c.lastName; return (
              <tr key={c.id} className={c.archivedAt?'opacity-60':''}>
                <td><div className="flex items-center gap-3"><div className="flex h-7 w-7 items-center justify-center rounded-full bg-violet-400/15 text-[10px] font-semibold text-violet-200 ring-1 ring-violet-400/20">{initials(name)}</div><div><div className="font-medium text-white">{name}</div><div className="text-[11px] text-slate-500">{c.jobTitle||'-'}</div></div></div></td>
                <td className="text-slate-300">{c.company?.name||'-'}</td>
                <td className="text-slate-400">{c.email||'-'}</td>
                <td className="text-slate-400">{c.phone||'-'}</td>
                <td className="text-slate-400">{relativeTime(c.createdAt)}</td>
                <td><div className="flex justify-end gap-1"><button className="btn-ghost h-8 w-8 p-0" onClick={()=>startEdit(c)} aria-label="Edit"><Pencil className="h-3.5 w-3.5" /></button>{c.archivedAt ? <button className="btn-ghost h-8 w-8 p-0" onClick={()=>restore(c.id)} aria-label="Restore"><RotateCcw className="h-3.5 w-3.5" /></button> : <button className="btn-ghost h-8 w-8 p-0 text-rose-300 hover:text-rose-200" onClick={()=>archive(c.id)} aria-label="Archive"><Archive className="h-3.5 w-3.5" /></button>}</div></td>
              </tr>
            ); })}
          </tbody></table></div>
        )}
      </div>
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4"><div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={()=>setShowForm(false)} />
          <div className="relative w-full max-w-2xl rounded-2xl border border-white/10 bg-[#0c121b]/95 p-6 shadow-2xl">
            <div className="mb-5 flex items-start justify-between"><div><h2 className="text-[18px] font-semibold text-white">{editingId?'Edit contact':'Create contact'}</h2><p className="mt-1 text-[13px] text-slate-400">Keep contact details up to date.</p></div><button className="btn-ghost h-8 w-8 p-0" onClick={()=>setShowForm(false)}><X className="h-4 w-4" /></button></div>
            <form className="grid gap-4 sm:grid-cols-2" onSubmit={onSubmit}>
              <div><label className="label">First name *</label><input className="input" value={form.firstName} onChange={e=>setForm({...form,firstName:e.target.value})} required /></div>
              <div><label className="label">Last name *</label><input className="input" value={form.lastName} onChange={e=>setForm({...form,lastName:e.target.value})} required /></div>
              <div><label className="label">Email</label><input className="input" type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} /></div>
              <div><label className="label">Phone</label><input className="input" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} /></div>
              <div className="sm:col-span-2"><label className="label">Job title</label><input className="input" value={form.jobTitle} onChange={e=>setForm({...form,jobTitle:e.target.value})} /></div>
              <div className="sm:col-span-2 flex justify-end gap-2 pt-2"><button type="button" className="btn-secondary" onClick={()=>setShowForm(false)}>Cancel</button><button type="submit" className="btn-primary">{editingId?'Save changes':'Create contact'}</button></div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
