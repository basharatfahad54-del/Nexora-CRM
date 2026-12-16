'use client';
import { useEffect, useState } from 'react';
import { Plus, Search, X, Handshake } from 'lucide-react';
import { apiFetch, formatCurrency, formatDate, isUnauthorizedError } from '@/lib/api';
type Deal = { id:string; title:string; amount?:number|string|null; currencyCode?:string; status:string; expectedCloseDate?:string|null; company?:{name:string}|null; stage?:{name:string}|null; pipeline?:{name:string}|null };
type ListRes = { success:boolean; data: Deal[] };
const empty = { title:'', amount:'', currencyCode:'USD', status:'OPEN', expectedCloseDate:'', pipelineId:'', stageId:'' };
function badge(s:string){ const m:Record<string,string>={OPEN:'badge-cyan',WON:'badge-green',LOST:'badge-rose'}; return <span className={`badge ${m[s]||'badge-gray'}`}>{s}</span>; }
export default function DealsPage(){
  const [items,setItems]=useState<Deal[]>([]); const [loading,setLoading]=useState(true); const [q,setQ]=useState(''); const [error,setError]=useState(''); const [notice,setNotice]=useState('');
  const [show,setShow]=useState(false); const [form,setForm]=useState(empty);
  const [pipelines,setPipelines]=useState<any[]>([]);
  async function load(){ setLoading(true); setError(''); try { const [d,p]=await Promise.all([apiFetch<ListRes>('/deals'), apiFetch<any>('/deals/pipelines').catch(()=>({data:[]}))]); setItems(d.data||[]); setPipelines((p as any).data||[]); } catch (err) { setItems([]); if (!isUnauthorizedError(err)) setError(err instanceof Error ? err.message : 'Unable to load deals.'); } finally { setLoading(false); } }
  useEffect(()=>{ void load(); },[]);
  async function create(e:React.FormEvent){ e.preventDefault(); setError(''); try {
    const pipelineId = form.pipelineId || pipelines[0]?.id; const stageId = form.stageId || pipelines[0]?.stages?.[0]?.id;
    if(!pipelineId || !stageId) { setError('A pipeline and stage are required. Create a pipeline in the API/seed first, or sign in to a configured workspace.'); return; }
    await apiFetch('/deals',{method:'POST', body: JSON.stringify({ title:form.title, amount: form.amount?Number(form.amount):undefined, currencyCode:form.currencyCode, status:form.status, expectedCloseDate: form.expectedCloseDate||undefined, pipelineId, stageId })});
    setNotice('Deal created.'); setShow(false); setForm(empty); await load();
  } catch(err){ setError(err instanceof Error?err.message:'Failed to create deal.'); } }
  const filtered = items.filter(d => !q || d.title.toLowerCase().includes(q.toLowerCase()) || (d.company?.name||'').toLowerCase().includes(q.toLowerCase()));
  const selectedPipeline = pipelines.find(p=>p.id===form.pipelineId) || pipelines[0];
  return (
    <div className="space-y-5">
      <div className="page-header"><div><p className="text-[12px] font-medium uppercase tracking-[0.16em] text-cyan-300/80">CRM</p><h1 className="page-title mt-1">Deals</h1><p className="page-sub">Track revenue opportunities across your pipeline.</p></div><button className="btn-primary" onClick={()=>setShow(true)}><Plus className="h-4 w-4" />New deal</button></div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-4"><p className="kpi-label">Open deals</p><p className="kpi-value">{items.filter(d=>d.status==='OPEN').length}</p></div>
        <div className="card p-4"><p className="kpi-label">Open value</p><p className="kpi-value">{formatCurrency(items.filter(d=>d.status==='OPEN').reduce((s,d)=>s+Number(d.amount||0),0))}</p></div>
        <div className="card p-4"><p className="kpi-label">Won value</p><p className="kpi-value">{formatCurrency(items.filter(d=>d.status==='WON').reduce((s,d)=>s+Number(d.amount||0),0))}</p></div>
      </div>
      <div className="card p-4"><div className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" /><input className="input pl-9" placeholder="Search deals..." value={q} onChange={e=>setQ(e.target.value)} /></div></div>
      {error && <div className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-[13px] text-rose-200">{error}</div>}
      {notice && <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-[13px] text-emerald-200">{notice}</div>}
      <div className="card overflow-hidden">
        {loading ? <div className="p-6 space-y-3">{[1,2,3,4].map(i=><div key={i} className="skeleton h-10 w-full" />)}</div> : filtered.length===0 ? (
          <div className="px-6 py-14 text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-cyan-400/10 text-cyan-300 ring-1 ring-cyan-400/20"><Handshake className="h-5 w-5" /></div><h3 className="mt-4 text-[15px] font-semibold text-white">No deals found</h3><p className="mt-1 text-[13px] text-slate-400">Create a deal to track revenue.</p></div>
        ) : (
          <div className="table-wrap"><table className="table"><thead><tr><th>Deal</th><th>Company</th><th>Stage</th><th>Amount</th><th>Close date</th><th>Status</th></tr></thead><tbody>
            {filtered.map(d => (<tr key={d.id}><td className="font-medium text-white">{d.title}</td><td className="text-slate-300">{d.company?.name||'-'}</td><td className="text-slate-400">{d.stage?.name||'-'}</td><td className="text-slate-200">{formatCurrency(Number(d.amount||0), d.currencyCode||'USD')}</td><td className="text-slate-400">{formatDate(d.expectedCloseDate)}</td><td>{badge(d.status)}</td></tr>))}
          </tbody></table></div>
        )}
      </div>
      {show && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4"><div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={()=>setShow(false)} />
          <div className="relative w-full max-w-xl rounded-2xl border border-white/10 bg-[#0c121b]/95 p-6 shadow-2xl">
            <div className="mb-5 flex items-start justify-between"><div><h2 className="text-[18px] font-semibold text-white">Create deal</h2><p className="mt-1 text-[13px] text-slate-400">Add an opportunity to your pipeline.</p></div><button className="btn-ghost h-8 w-8 p-0" onClick={()=>setShow(false)}><X className="h-4 w-4" /></button></div>
            <form className="grid gap-4 sm:grid-cols-2" onSubmit={create}>
              <div className="sm:col-span-2"><label className="label">Deal title *</label><input className="input" value={form.title} onChange={e=>setForm({...form,title:e.target.value})} required /></div>
              <div><label className="label">Amount (USD)</label><input className="input" type="number" min="0" value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})} /></div>
              <div><label className="label">Expected close</label><input className="input" type="date" value={form.expectedCloseDate} onChange={e=>setForm({...form,expectedCloseDate:e.target.value})} /></div>
              <div><label className="label">Pipeline</label><select className="input" value={form.pipelineId || selectedPipeline?.id || ''} onChange={e=>setForm({...form,pipelineId:e.target.value, stageId:''})}>{pipelines.map((p:any)=><option key={p.id} value={p.id}>{p.name}</option>)}{pipelines.length===0 && <option value="">No pipeline (seed required)</option>}</select></div>
              <div><label className="label">Stage</label><select className="input" value={form.stageId} onChange={e=>setForm({...form,stageId:e.target.value})}><option value="">Select stage</option>{(selectedPipeline?.stages||[]).map((s:any)=><option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
              <div className="sm:col-span-2 flex justify-end gap-2 pt-2"><button type="button" className="btn-secondary" onClick={()=>setShow(false)}>Cancel</button><button type="submit" className="btn-primary">Create deal</button></div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
