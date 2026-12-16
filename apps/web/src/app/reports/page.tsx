'use client';

export default function ReportsPage() {
  return (
    <div className="space-y-5">
      <div className="page-header">
        <div>
          <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-cyan-300/80">Insights</p>
          <h1 className="page-title mt-1">Reports &amp; Analytics</h1>
          <p className="page-sub">Performance metrics and revenue insights.</p>
        </div>
      </div>
      <div className="card p-10 text-center">
        <p className="text-[15px] font-medium text-slate-200">Reporting is not available in this release</p>
        <p className="mt-2 text-[13px] text-slate-500">
          Dashboard metrics are live. Advanced reports are planned for a later phase.
        </p>
      </div>
    </div>
  );
}
