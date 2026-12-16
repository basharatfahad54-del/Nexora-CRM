'use client';

export default function SearchPage() {
  return (
    <div className="space-y-5">
      <div className="page-header">
        <div>
          <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-cyan-300/80">Workspace</p>
          <h1 className="page-title mt-1">Search</h1>
          <p className="page-sub">Cross-workspace search.</p>
        </div>
      </div>
      <div className="card p-10 text-center">
        <p className="text-[15px] font-medium text-slate-200">Global search is not available in this release</p>
        <p className="mt-2 text-[13px] text-slate-500">Use each module&apos;s search filter until unified search is implemented.</p>
      </div>
    </div>
  );
}
