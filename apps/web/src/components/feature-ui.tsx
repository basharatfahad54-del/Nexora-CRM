import type { ReactNode } from 'react';

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  actions,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="page-header">
      <div>
        {eyebrow ? (
          <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-cyan-300/80">{eyebrow}</p>
        ) : null}
        <h1 className="page-title mt-1">{title}</h1>
        {subtitle ? <p className="page-sub">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function StatusBadge({ value }: { value?: string | null }) {
  const status = (value ?? 'UNKNOWN').toUpperCase();
  const map: Record<string, string> = {
    NEW: 'badge-cyan',
    PENDING: 'badge-amber',
    VALID: 'badge-green',
    INVALID: 'badge-rose',
    DUPLICATE: 'badge-amber',
    IMPORTED: 'badge-green',
    SKIPPED: 'badge-gray',
    FAILED: 'badge-rose',
    PROCESSING: 'badge-cyan',
    COMPLETED: 'badge-green',
    APPROVED: 'badge-violet',
    SENDING: 'badge-blue',
    SENT: 'badge-green',
    DELIVERED: 'badge-green',
    BOUNCED: 'badge-rose',
    COMPLAINED: 'badge-rose',
    PARTIALLY_SENT: 'badge-amber',
    CANCELLED: 'badge-gray',
    QUEUED: 'badge-blue',
    UNSUBSCRIBED: 'badge-gray',
  };
  return <span className={`badge ${map[status] ?? 'badge-gray'}`}>{status.replaceAll('_', ' ')}</span>;
}

export function Notice({
  kind = 'error',
  children,
}: {
  kind?: 'error' | 'info' | 'success';
  children: ReactNode;
}) {
  const style =
    kind === 'error'
      ? 'border-rose-400/25 bg-rose-500/10 text-rose-200'
      : kind === 'success'
        ? 'border-emerald-400/25 bg-emerald-500/10 text-emerald-200'
        : 'border-cyan-400/25 bg-cyan-500/10 text-cyan-100';
  return <div className={`rounded-lg border px-3 py-2 text-[13px] ${style}`}>{children}</div>;
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="card flex flex-col items-center px-6 py-12 text-center">
      <h2 className="text-[15px] font-semibold text-white">{title}</h2>
      <p className="mt-1 max-w-md text-[13px] text-slate-400">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function LoadingState({ label = 'Loading...' }: { label?: string }) {
  return (
    <div className="card-pad flex items-center gap-3 text-[13px] text-slate-400">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-cyan-300/30 border-t-cyan-300" />
      {label}
    </div>
  );
}
