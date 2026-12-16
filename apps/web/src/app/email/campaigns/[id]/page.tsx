'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, CheckCircle2, Megaphone, Play, RefreshCw, XCircle } from 'lucide-react';
import { apiFetch, ApiError, formatDateTime } from '@/lib/api';
import { LoadingState, Notice, PageHeader, StatusBadge } from '@/components/feature-ui';

type CampaignRecipient = {
  id: string;
  email: string;
  displayName: string | null;
  status: string;
  skipReason: string | null;
  error: string | null;
};
type Campaign = {
  id: string;
  name: string;
  status: string;
  recipientType: string;
  subject: string;
  body: string;
  totalRecipients: number;
  sentCount: number;
  failedCount: number;
  skippedCount: number;
  approvedAt: string | null;
  createdAt: string;
  recipients: CampaignRecipient[];
  createdBy: { name: string };
};
type Preview = {
  recipientId: string;
  email: string;
  name: string;
  status: string;
  skipReason: string | null;
  subject?: string;
  body?: string;
};
type Payload = { campaign: Campaign; previews: Preview[] };

export default function CampaignDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [data, setData] = useState<Payload | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await apiFetch<{ success: boolean; data: Payload }>(`/email/campaigns/${id}/preview`);
      setData(response.data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load campaign.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (data?.campaign.status !== 'SENDING' && data?.campaign.status !== 'APPROVED') return;
    const timer = setInterval(() => void load(), 3000);
    return () => clearInterval(timer);
  }, [data?.campaign.status, load]);

  async function action(name: 'approve' | 'send' | 'cancel') {
    const labels = {
      approve: 'Approve this campaign for sending?',
      send: 'Queue this approved campaign for delivery to all eligible recipients?',
      cancel: 'Cancel this campaign? Pending sends will be stopped.',
    };
    if (name !== 'approve' && !window.confirm(labels[name])) return;
    setBusy(name);
    setError('');
    setNotice('');
    try {
      const response = await apiFetch<{ success: boolean; data: unknown; queued?: number; skipped?: number }>(
        `/email/campaigns/${id}/${name}`,
        { method: 'POST', body: '{}' },
      );
      setNotice(
        name === 'send'
          ? `Queued ${response.queued ?? 0} messages; ${response.skipped ?? 0} recipients skipped.`
          : `Campaign ${name}d.`,
      );
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : `Unable to ${name} campaign.`);
    } finally {
      setBusy('');
    }
  }

  if (loading && !data) return <LoadingState label="Loading campaign..." />;

  const campaign = data?.campaign;
  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Email / Campaign"
        title={campaign?.name ?? 'Campaign'}
        subtitle={`Created ${campaign ? formatDateTime(campaign.createdAt) : ''} by ${campaign?.createdBy.name ?? ''}`}
        actions={
          <>
            <Link className="btn-secondary" href="/email/campaigns"><ArrowLeft className="h-4 w-4" /> Campaigns</Link>
            <button className="btn-secondary" type="button" onClick={() => void load()} disabled={loading}>
              <RefreshCw className="h-4 w-4" /> Refresh
            </button>
            {campaign?.status === 'DRAFT' ? (
              <button className="btn-primary" type="button" disabled={busy !== ''} onClick={() => void action('approve')}>
                <CheckCircle2 className="h-4 w-4" /> {busy === 'approve' ? 'Approving...' : 'Approve'}
              </button>
            ) : null}
            {campaign?.status === 'APPROVED' ? (
              <button className="btn-primary" type="button" disabled={busy !== ''} onClick={() => void action('send')}>
                <Play className="h-4 w-4" /> {busy === 'send' ? 'Queuing...' : 'Approve and send'}
              </button>
            ) : null}
            {campaign && ['DRAFT', 'APPROVED', 'SENDING'].includes(campaign.status) ? (
              <button className="btn-danger" type="button" disabled={busy !== ''} onClick={() => void action('cancel')}>
                <XCircle className="h-4 w-4" /> Cancel campaign
              </button>
            ) : null}
          </>
        }
      />

      {error ? <Notice>{error}</Notice> : null}
      {notice ? <Notice kind="success">{notice}</Notice> : null}

      {campaign ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="card-pad"><p className="kpi-label">Status</p><div className="mt-2"><StatusBadge value={campaign.status} /></div></div>
            <div className="card-pad"><p className="kpi-label">Recipients</p><p className="mt-1 text-[20px] font-semibold text-white">{campaign.totalRecipients}</p></div>
            <div className="card-pad"><p className="kpi-label">Sent</p><p className="mt-1 text-[20px] font-semibold text-white">{campaign.sentCount}</p></div>
            <div className="card-pad"><p className="kpi-label">Failed</p><p className="mt-1 text-[20px] font-semibold text-white">{campaign.failedCount}</p></div>
            <div className="card-pad"><p className="kpi-label">Skipped</p><p className="mt-1 text-[20px] font-semibold text-white">{campaign.skippedCount}</p></div>
          </div>

          <div className="card-pad">
            <h2 className="text-[15px] font-semibold text-white">Campaign message</h2>
            <p className="mt-2 text-[13px] text-slate-200">{campaign.subject}</p>
            <pre className="mt-3 max-h-52 overflow-auto whitespace-pre-wrap rounded-lg border border-white/5 bg-black/20 p-3 text-[13px] text-slate-300">
              {campaign.body}
            </pre>
          </div>

          <div className="card-pad">
            <div className="mb-3 flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-cyan-300" />
              <h2 className="text-[15px] font-semibold text-white">Personalized previews</h2>
              <span className="text-[12px] text-slate-500">First 25 recipients</span>
            </div>
            {(data?.previews ?? []).length === 0 ? (
              <p className="text-[13px] text-slate-400">No recipients were added to this campaign.</p>
            ) : (
              <div className="space-y-3">
                {data?.previews.map((preview) => (
                  <details className="rounded-lg border border-white/5 bg-black/20 p-3" key={preview.recipientId}>
                    <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2 text-[13px]">
                      <span className="font-medium text-slate-100">{preview.name} · {preview.email}</span>
                      <StatusBadge value={preview.status} />
                    </summary>
                    {preview.skipReason ? (
                      <p className="mt-2 text-[12px] text-rose-300">{preview.skipReason}</p>
                    ) : (
                      <div className="mt-3 space-y-2">
                        <p className="text-[13px] text-slate-200">{preview.subject}</p>
                        <pre className="max-h-40 overflow-auto whitespace-pre-wrap text-[12px] text-slate-400">{preview.body}</pre>
                      </div>
                    )}
                  </details>
                ))}
              </div>
            )}
          </div>

          <div className="card-pad">
            <h2 className="text-[15px] font-semibold text-white">Recipient status</h2>
            <div className="table-wrap mt-3">
              <table className="table">
                <thead><tr><th>Recipient</th><th>Status</th><th>Note</th></tr></thead>
                <tbody>
                  {campaign.recipients.map((recipient) => (
                    <tr key={recipient.id}>
                      <td>{recipient.displayName ?? recipient.email}<div className="text-[12px] text-slate-500">{recipient.email}</div></td>
                      <td><StatusBadge value={recipient.status} /></td>
                      <td className="text-[12px] text-slate-400">{recipient.skipReason ?? recipient.error ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
