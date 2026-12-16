'use client';
import { useEffect, useState } from 'react';
import { Plus, CheckCircle2 } from 'lucide-react';
import { apiFetch, formatDate, isUnauthorizedError } from '@/lib/api';
type Task = { id:string; title:string; status:string; dueAt?:string|null; priority?:string|null };
export default function TasksPage(){
  const [items,setItems]=useState<Task[]>([]); const [loading,setLoading]=useState(true); const [title,setTitle]=useState(''); const [error,setError]=useState('');
  async function load(){ setLoading(true); setError(''); try{ const r=await apiFetch<any>('/tasks'); setItems(r.data||[]);} catch(err){ setItems([]); if (!isUnauthorizedError(err)) setError(err instanceof Error?err.message:'Unable to load tasks.');} finally{ setLoading(false);} }
  useEffect(()=>{ void load(); },[]);
  async function add(e:React.FormEvent){ e.preventDefault(); if(!title.trim()) return; setError(''); try{ await apiFetch('/tasks',{method:'POST', body: JSON.stringify({title, status:'PENDING'})}); setTitle(''); await load(); } catch(err){ setError(err instanceof Error?err.message:'Sign in to create tasks.'); } }
  async function toggle(t:Task){ try{ await apiFetch('/tasks/'+t.id,{method:'PATCH', body: JSON.stringify({status: t.status==='COMPLETED'?'PENDING':'COMPLETED'})}); await load(); } catch(err){ setError(err instanceof Error?err.message:'Update failed.'); } }
  const pending=items.filter(t=>t.status!=='COMPLETED' && t.status!=='CANCELLED');
  return (<div className="space-y-5">
    <div className="page-header"><div><p className="text-[12px] font-medium uppercase tracking-[0.16em] text-cyan-300/80">Work</p><h1 className="page-title mt-1">Tasks</h1><p className="page-sub">Manage follow-ups and daily sales actions.</p></div></div>
    <div className="grid gap-4 sm:grid-cols-3"><div className="card p-4"><p className="kpi-label">Pending</p><p className="kpi-value">{pending.length}</p></div><div className="card p-4"><p className="kpi-label">Completed</p><p className="kpi-value">{items.filter(t=>t.status==='COMPLETED').length}</p></div><div className="card p-4"><p className="kpi-label">Due today</p><p className="kpi-value">{items.filter(t=>t.dueAt && new Date(t.dueAt).toDateString()===new Date().toDateString()).length}</p></div></div>
    <div className="card p-4"><form onSubmit={add} className="flex gap-2"><input className="input flex-1" placeholder="Add a task..." value={title} onChange={e=>setTitle(e.target.value)} /><button className="btn-primary" type="submit"><Plus className="h-4 w-4" />Add task</button></form>{error && <p className="mt-2 text-[12px] text-rose-300">{error}</p>}</div>
    <div className="card overflow-hidden">{loading? <div className="p-6 space-y-3">{[1,2,3].map(i=><div key={i} className="skeleton h-10 w-full"/>)}</div> : items.length===0 ? <div className="p-10 text-center text-slate-400">No tasks yet.</div> : (
      <ul className="divide-y divide-white/[0.06]">{items.map(t=> (
        <li key={t.id} className="flex items-center gap-3 px-4 py-3 hover:bg-white/[0.02]">
          <button onClick={()=>toggle(t)} className={t.status==='COMPLETED'?'flex h-5 w-5 items-center justify-center rounded border border-emerald-400/40 bg-emerald-400/15 text-emerald-300':'flex h-5 w-5 items-center justify-center rounded border border-white/20 bg-transparent text-transparent hover:border-cyan-400/50'} aria-label="Toggle task">{t.status==='COMPLETED' && <CheckCircle2 className="h-3.5 w-3.5" />}</button>
          <div className="min-w-0 flex-1"><p className={t.status==='COMPLETED'?'text-[13px] text-slate-500 line-through':'text-[13px] text-slate-100'}>{t.title}</p><p className="text-[11px] text-slate-500">{t.dueAt?('Due '+formatDate(t.dueAt)):'No due date'}{t.priority?(' ? '+t.priority):''}</p></div>
          <span className={t.status==='COMPLETED'?'badge badge-green':t.status==='CANCELLED'?'badge badge-gray':'badge badge-cyan'}>{t.status}</span>
        </li>
      ))}</ul>
    )}</div>
  </div>);
}
