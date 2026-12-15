import { Mail } from 'lucide-react';

export default function EmailPage() {
  return (
    <div className="space-y-5">
      <div className="page-header">
        <div>
          <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-cyan-300/80">Insights</p>
          <h1 className="page-title mt-1">Email</h1>
          <p className="page-sub">Communication hub for customer conversations.</p>
        </div>
      </div>
      <div className="card flex flex-col items-center px-6 py-14 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-cyan-400/10 text-cyan-300 ring-1 ring-cyan-400/20">
          <Mail className="h-5 w-5" />
        </div>
        <h2 className="mt-4 text-[15px] font-semibold text-white">Email sync is not available yet</h2>
        <p className="mt-1 max-w-md text-[13px] text-slate-400">
          No messages are connected. Email synchronization and composing will be available after a provider integration is implemented.
        </p>
      </div>
    </div>
  );
}
