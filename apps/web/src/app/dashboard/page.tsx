'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Target, Handshake, TrendingUp, DollarSign, Clock, CheckSquare, Plus, Activity, CalendarDays, Mail, Phone, Sparkles, RefreshCw } from 'lucide-react';
import { apiFetch, formatCurrency, formatDate, relativeTime, initials, isUnauthorizedError } from '@/lib/api';

type Summary = { totalLeads: number; qualifiedLeads: number; convertedLeads: number; conversionRate: number; leadsByStatus: { status: string; count: number }[]; leadsBySource: { source: string; count: number }[]; activeDeals: number; pipelineValue: number; wonRevenue: number; pendingTasks: number; };
type PipelineData = { pipeline: { id: string; name: string } | null; stages: { stageId: string; name: string; count: number; value: number; isWon: boolean; isLost: boolean }[] };
type TaskSummary = { pending: number; completed: number; cancelled: number; overdue: number };
type Lead = { id: string; name: string; companyName?: string | null; status?: string | null; createdAt: string; email?: string | null };
type Deal = { id: string; title: string; amount?: number | string | null; status: string; expectedCloseDate?: string | null; company?: { name: string } | null; stage?: { name: string } | null };
type ActivityItem = { id: string; type: string; subject?: string | null; createdAt: string; actor?: { name: string } | null; lead?: { name: string } | null; deal?: { title: string } | null };

function StatCard({ label, value, icon: Icon, detail, accent = 'cyan' }: { label: string; value: string; icon: any; detail?: string; accent?: 'cyan'|'blue'|'violet'|'green' }) {
  const ring = { cyan: 'from-cyan-400/20 to-cyan-400/0 text-cyan-300 ring-cyan-400/20', blue: 'from-blue-400/20 to-blue-400/0 text-blue-300 ring-blue-400/20', violet: 'from-violet-400/20 to-violet-400/0 text-violet-300 ring-violet-400/20', green: 'from-emerald-400/20 to-emerald-400/0 text-emerald-300 ring-emerald-400/20' }[accent];
  return (
    <div className="card glass-hover p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="kpi-label">{label}</p>
          <p className="kpi-value">{value}</p>
          {detail && <p className="kpi-delta">{detail}</p>}
        </div>
        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-b ${ring} ring-1`}><Icon className="h-4 w-4" /></div>
      </div>
    </div>
  );
}

function statusBadge(status?: string | null) {
  const s = (status || '').toUpperCase();
  const map: Record<string, string> = { NEW: 'badge-cyan', CONTACTED: 'badge-blue', QUALIFIED: 'badge-green', CONVERTED: 'badge-green', LOST: 'badge-rose', OPEN: 'badge-cyan', WON: 'badge-green' };
  return <span className={`badge ${map[s] || 'badge-gray'}`}>{s || 'UNKNOWN'}</span>;
}

export default function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [live, setLive] = useState(false);
  const [publicPreview, setPublicPreview] = useState(false);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const [summary, setSummary] = useState<Summary>({ totalLeads: 0, qualifiedLeads: 0, convertedLeads: 0, conversionRate: 0, leadsByStatus: [], leadsBySource: [], activeDeals: 0, pipelineValue: 0, wonRevenue: 0, pendingTasks: 0 });
  const [pipeline, setPipeline] = useState<PipelineData>({ pipeline: null, stages: [] });
  const [taskSummary, setTaskSummary] = useState<TaskSummary>({ pending: 0, completed: 0, cancelled: 0, overdue: 0 });
  const [leads, setLeads] = useState<Lead[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [userName, setUserName] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLive(false);
    setError('');

    (async () => {
      try {
        const me = await apiFetch<any>('/auth/me');
        const u = me?.data?.user || me?.data;
        if (active && u?.name) setUserName(u.name);
        const [s, p, t, l, d, a] = await Promise.all([
          apiFetch<any>('/dashboard/summary'),
          apiFetch<any>('/dashboard/pipeline'),
          apiFetch<any>('/dashboard/tasks'),
          apiFetch<any>('/leads?pageSize=5'),
          apiFetch<any>('/deals?pageSize=5'),
          apiFetch<any>('/activities?pageSize=6'),
        ]);
        if (!active) return;
        setSummary(s.data); setPipeline(p.data); setTaskSummary(t.data);
        setLeads(l.data || []);
        setDeals(d.data || []);
        setActivities(a.data || []);
        setLive(true);
        setPublicPreview(false);
      } catch (err) {
        if (!active) return;
        if (isUnauthorizedError(err)) {
          try {
            const preview = await apiFetch<any>('/dashboard/public-preview');
            if (!active) return;
            setSummary(preview.data.summary);
            setPipeline(preview.data.pipeline);
            setTaskSummary(preview.data.taskSummary);
            setLeads(preview.data.leads || []);
            setDeals(preview.data.deals || []);
            setActivities(preview.data.activities || []);
            setPublicPreview(true);
            setLive(true);
          } catch (previewError) {
            setLive(false);
            setError(previewError instanceof Error ? previewError.message : 'Unable to load dashboard preview.');
          }
        } else {
          setLive(false);
          setError(err instanceof Error ? err.message : 'Unable to load dashboard data.');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [refreshKey]);

  const maxStage = Math.max(1, ...pipeline.stages.map(s => s.value || s.count || 0));
  const unavailableDetail = loading
    ? 'Loading live data'
    : error
      ? 'Retry to reconnect'
      : 'Live data unavailable';

  return (
    <div className="space-y-5">
      <section className="dashboard-hero relative isolate overflow-hidden rounded-2xl">
        <div className="dashboard-hero-art absolute inset-y-0 right-0 hidden w-[56%] opacity-90 md:block" role="img" aria-label="Abstract orbital illustration in Nexora's cyan, blue, and violet brand colors" />
        <div className="relative max-w-xl p-6 sm:p-8 lg:p-10">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-cyan/20 bg-cyan/[0.07] px-2.5 py-1 text-[11px] font-medium tracking-wide text-cyan-200">
            <span className="h-1.5 w-1.5 rounded-full bg-cyan shadow-[0_0_10px_#00E5FF]" />
            {live ? publicPreview ? 'LIVE PUBLIC PREVIEW' : 'LIVE WORKSPACE' : error ? 'DATA UNAVAILABLE' : 'SALES OVERVIEW'}
          </div>
          <h1 className="max-w-lg text-[25px] font-semibold leading-tight tracking-[-0.03em] text-ink sm:text-[30px]">
            {userName ? `Welcome back, ${userName.split(' ')[0]}.` : 'Turn customer momentum into your next win.'}
          </h1>
          <p className="mt-3 max-w-md text-[13px] leading-6 text-slate-400">
            Your pipeline, priorities, and customer activity — brought into focus.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link href="/leads?new=1" className="btn-primary"><Plus className="h-4 w-4" />Add a lead</Link>
            <Link href="/deals" className="btn-secondary">Explore deals</Link>
          </div>
        </div>
      </section>

      {publicPreview && !loading && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-cyan-400/20 bg-cyan-400/[0.05] px-4 py-3 text-[13px] text-slate-200" role="status">
          <span>Read-only live preview. Sign in to manage CRM records and activity.</span>
          <Link href="/login" className="btn-secondary h-8 px-3 text-[12px]">Sign in to manage</Link>
        </div>
      )}
      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-400/20 bg-rose-400/[0.06] px-4 py-3 text-[13px] text-rose-200" role="alert">
          <span>{error}</span>
          <button type="button" className="btn-secondary h-8 px-3 text-[12px]" onClick={() => setRefreshKey(key => key + 1)} disabled={loading}>
            <RefreshCw className="h-3.5 w-3.5" />Retry
          </button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total leads" value={loading ? '...' : live ? summary.totalLeads.toLocaleString() : '—'} icon={Target} detail={live ? `${summary.qualifiedLeads} qualified` : unavailableDetail} accent="cyan" />
        <StatCard label="Active deals" value={loading ? '...' : live ? summary.activeDeals.toLocaleString() : '—'} icon={Handshake} detail={live ? 'Open opportunities' : unavailableDetail} accent="blue" />
        <StatCard label="Pipeline value" value={loading ? '...' : live ? formatCurrency(summary.pipelineValue) : '—'} icon={TrendingUp} detail={live ? 'Across active deals' : unavailableDetail} accent="violet" />
        <StatCard label="Won revenue" value={loading ? '...' : live ? formatCurrency(summary.wonRevenue) : '—'} icon={DollarSign} detail={live ? `${summary.conversionRate}% lead conversion` : unavailableDetail} accent="green" />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="card p-5 xl:col-span-2">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div><h2 className="text-[16px] font-semibold text-white">Sales pipeline</h2><p className="mt-0.5 text-[12px] text-slate-400">{pipeline.pipeline?.name || 'Pipeline'} stage value distribution</p></div>
            <Link href="/deals" className="text-[12px] text-cyan-300 hover:text-cyan-200">View deals</Link>
          </div>
          <div className="space-y-3">
            {pipeline.stages.map((s, i) => {
              const pct = Math.max(6, Math.round(((s.value || s.count) / maxStage) * 100));
              const colors = ['from-cyan-400 to-cyan-500', 'from-sky-400 to-blue-500', 'from-blue-400 to-indigo-500', 'from-violet-400 to-violet-500', 'from-emerald-400 to-emerald-500'];
              return (
                <div key={s.stageId} className="grid grid-cols-[140px_1fr_90px] items-center gap-3 text-[13px]">
                  <div className="truncate text-slate-300">{s.name}</div>
                  <div className="h-2.5 rounded-full bg-white/[0.06]"><div className={`h-2.5 rounded-full bg-gradient-to-r ${colors[i % colors.length]} shadow-[0_0_14px_rgba(34,211,238,0.25)]`} style={{ width: `${pct}%` }} /></div>
                  <div className="text-right"><span className="font-medium text-white">{formatCurrency(s.value)}</span><span className="ml-1.5 text-[11px] text-slate-500">{s.count}</span></div>
                </div>
              );
            })}
            {!loading && pipeline.stages.length === 0 && <p className="py-6 text-center text-[13px] text-slate-500">{live ? 'No pipeline data yet. Create a deal to populate this chart.' : 'Pipeline data could not be loaded.'}</p>}
          </div>
        </div>

        <div className="card p-5">
          <div className="mb-4"><h2 className="text-[16px] font-semibold text-white">Lead performance</h2><p className="mt-0.5 text-[12px] text-slate-400">Status and source breakdown</p></div>
          <div className="mb-4 grid grid-cols-2 gap-3 border-b border-white/10 pb-4">
            <div><p className="text-[11px] text-slate-500">Total leads</p><p className="mt-1 text-[18px] font-semibold text-white">{live ? summary.totalLeads : '—'}</p></div>
            <div><p className="text-[11px] text-slate-500">Conversion rate</p><p className="mt-1 text-[18px] font-semibold text-white">{live ? `${summary.conversionRate}%` : '—'}</p></div>
          </div>
          {!live ? <p className="py-4 text-center text-[12px] text-slate-500">{loading ? 'Loading lead performance...' : 'Lead performance could not be loaded.'}</p> : summary.totalLeads === 0 ? <p className="py-4 text-center text-[12px] text-slate-500">No leads to chart yet.</p> : (
            <div className="space-y-4">
              <div>
                <h3 className="mb-2 text-[11px] font-medium uppercase tracking-wide text-slate-500">By status</h3>
                <div className="space-y-2.5">
                  {summary.leadsByStatus.map(({ status, count }) => {
                    const colors: Record<string, string> = { NEW: 'bg-cyan-400', CONTACTED: 'bg-blue-400', QUALIFIED: 'bg-violet-400', CONVERTED: 'bg-emerald-400', LOST: 'bg-rose-400' };
                    const width = Math.round((count / summary.totalLeads) * 100);
                    return <div key={status} className="grid grid-cols-[78px_1fr_25px] items-center gap-2 text-[11px]"><span className="truncate capitalize text-slate-400">{status.toLowerCase()}</span><div className="h-1.5 rounded-full bg-white/[0.06]" role="img" aria-label={`${status.toLowerCase()}: ${count} leads`}><div className={`h-1.5 rounded-full ${colors[status] || 'bg-slate-400'}`} style={{ width: `${width}%` }} /></div><span className="text-right tabular-nums text-slate-300">{count}</span></div>;
                  })}
                </div>
              </div>
              <div className="border-t border-white/[0.06] pt-3">
                <h3 className="mb-2 text-[11px] font-medium uppercase tracking-wide text-slate-500">By source</h3>
                <div className="space-y-2">
                  {summary.leadsBySource.map(({ source, count }) => {
                    const width = Math.round((count / summary.totalLeads) * 100);
                    return <div key={source} className="grid grid-cols-[78px_1fr_25px] items-center gap-2 text-[11px]"><span className="truncate capitalize text-slate-400">{source.toLowerCase().replace(/_/g, ' ')}</span><div className="h-1.5 rounded-full bg-white/[0.06]" role="img" aria-label={`${source.toLowerCase().replace(/_/g, ' ')}: ${count} leads`}><div className="h-1.5 rounded-full bg-gradient-to-r from-blue-400 to-cyan-400" style={{ width: `${width}%` }} /></div><span className="text-right tabular-nums text-slate-300">{count}</span></div>;
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="card p-5 xl:col-span-2">
          <div className="mb-4 flex items-center justify-between gap-3"><div><h2 className="text-[16px] font-semibold text-white">Recent leads</h2><p className="mt-0.5 text-[12px] text-slate-400">Newest prospects in your workspace</p></div><Link href="/leads" className="text-[12px] text-cyan-300 hover:text-cyan-200">All leads</Link></div>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Lead</th><th>Company</th><th>Status</th><th>Created</th><th className="text-right">Action</th></tr></thead>
              <tbody>
                {leads.slice(0,5).map((l) => (
                  <tr key={l.id}>
                    <td><div className="flex items-center gap-3"><div className="flex h-7 w-7 items-center justify-center rounded-full bg-white/[0.06] text-[10px] font-semibold text-slate-200 ring-1 ring-white/10">{initials(l.name)}</div><div><div className="font-medium text-white">{l.name}</div><div className="text-[11px] text-slate-500">{l.email || 'No email'}</div></div></div></td>
                    <td className="text-slate-300">{l.companyName || '?'}</td>
                    <td>{statusBadge(l.status)}</td>
                    <td className="text-slate-400">{relativeTime(l.createdAt)}</td>
                    <td className="text-right"><Link href="/leads" className="btn-ghost h-7 px-2 text-[12px]">Open</Link></td>
                  </tr>
                ))}
                {leads.length === 0 && <tr><td colSpan={5} className="py-8 text-center text-slate-500">{loading ? 'Loading leads...' : live ? 'No leads yet.' : 'Lead data could not be loaded.'}</td></tr>}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card p-5">
          <div className="mb-4 flex items-center justify-between"><div><h2 className="text-[16px] font-semibold text-white">Tasks due</h2><p className="mt-0.5 text-[12px] text-slate-400">Follow-ups that need attention</p></div><Link href="/tasks" className="text-[12px] text-cyan-300 hover:text-cyan-200">View tasks</Link></div>
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.03] p-3"><div className="flex items-center gap-3"><div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-400/10 text-cyan-300 ring-1 ring-cyan-400/20"><CheckSquare className="h-4 w-4" /></div><div><p className="text-[13px] font-medium text-white">Pending</p><p className="text-[11px] text-slate-500">Awaiting action</p></div></div><span className="text-[20px] font-semibold text-white">{live ? taskSummary.pending : '—'}</span></div>
            <div className="flex items-center justify-between rounded-lg border border-rose-400/15 bg-rose-400/[0.05] p-3"><div className="flex items-center gap-3"><div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-400/10 text-rose-300 ring-1 ring-rose-400/20"><Clock className="h-4 w-4" /></div><div><p className="text-[13px] font-medium text-white">Overdue</p><p className="text-[11px] text-slate-500">Needs immediate follow-up</p></div></div><span className="text-[20px] font-semibold text-rose-200">{live ? taskSummary.overdue : '—'}</span></div>
            <div className="flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.03] p-3"><div className="flex items-center gap-3"><div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-400/10 text-emerald-300 ring-1 ring-emerald-400/20"><TrendingUp className="h-4 w-4" /></div><div><p className="text-[13px] font-medium text-white">Completed</p><p className="text-[11px] text-slate-500">This workspace</p></div></div><span className="text-[20px] font-semibold text-white">{live ? taskSummary.completed : '—'}</span></div>
          </div>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <div className="card p-5">
          <div className="mb-4 flex items-center justify-between"><div><h2 className="text-[16px] font-semibold text-white">Deal performance</h2><p className="mt-0.5 text-[12px] text-slate-400">Active opportunities by value</p></div><Link href="/deals" className="text-[12px] text-cyan-300 hover:text-cyan-200">All deals</Link></div>
          <div className="space-y-3">
            {deals.slice(0,4).map((d) => {
              const amt = Number(d.amount || 0);
              const pct = Math.max(8, Math.round((amt / Math.max(1, ...deals.map(x=>Number(x.amount||0)))) * 100));
              return (
                <div key={d.id} className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0"><p className="truncate text-[13px] font-medium text-white">{d.title}</p><p className="mt-0.5 text-[11px] text-slate-500">{d.company?.name || 'No company'} / {d.stage?.name || d.status}</p></div>
                    <div className="text-right"><p className="text-[13px] font-semibold text-slate-100">{formatCurrency(amt)}</p><p className="text-[11px] text-slate-500">{formatDate(d.expectedCloseDate)}</p></div>
                  </div>
                  <div className="mt-2 h-1.5 rounded-full bg-white/[0.06]"><div className="h-1.5 rounded-full bg-gradient-to-r from-cyan-400 to-blue-500" style={{width:`${pct}%`}} /></div>
                </div>
              );
            })}
            {deals.length === 0 && <p className="py-6 text-center text-[13px] text-slate-500">{loading ? 'Loading deals...' : live ? 'No deals yet. Create one to start tracking revenue.' : 'Deal data could not be loaded.'}</p>}
          </div>
        </div>

        <div className="card p-5">
          <div className="mb-4"><h2 className="text-[16px] font-semibold text-white">Recent activity</h2><p className="mt-0.5 text-[12px] text-slate-400">Latest updates across your team</p></div>
          <div className="space-y-4">
            {activities.slice(0,5).map((a) => {
              const iconMap: any = { CALL: Phone, EMAIL: Mail, MEETING: CalendarDays, NOTE: Sparkles, TASK: CheckSquare };
              const I = iconMap[(a.type||'').toUpperCase()] || Activity;
              return (
                <div key={a.id} className="flex gap-3">
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/[0.05] text-slate-300 ring-1 ring-white/10"><I className="h-3.5 w-3.5" /></div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] text-slate-200"><span className="font-medium text-white">{a.actor?.name || 'System'}</span> <span className="text-slate-400">{(a.type || 'update').toLowerCase()}</span></p>
                    <p className="truncate text-[12px] text-slate-400">{a.subject || a.lead?.name || a.deal?.title || 'Activity recorded'}</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">{relativeTime(a.createdAt)}</p>
                  </div>
                </div>
              );
            })}
            {activities.length === 0 && <p className="py-6 text-center text-[13px] text-slate-500">{loading ? 'Loading activity...' : live ? 'No recent activity.' : 'Activity could not be loaded.'}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
