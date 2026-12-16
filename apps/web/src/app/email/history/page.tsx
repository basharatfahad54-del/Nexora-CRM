'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, RotateCcw, Search } from 'lucide-react';
import { apiFetch, ApiError, formatDateTime } from '@/lib/api';
import { LoadingState, Notice, PageHeader, StatusBadge } from '@/components/feature-ui';

type Message = {
  id: string;
  toEmail: string;
  subject: string;
  status: string;
  error: string | null;
  sentAt: string | null;
  deliveredAt: string | null;
  createdAt: string;
  campaign: { id: string; name: string } | null;
  events: Array<{ type: string; occurredAt: string }>;
};

export default function EmailHistoryPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const query = new URLSearchParams({ pageSize: '100' });
      if (status) query.set('status', status);
      if (search.trim()) query.set('search', search.trim());
      const response = await apiFetch<{ success: boolean; data: Message[] }>(`/email/messages?${query.toString()}`);
      setMessages(response.data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load email history.');
    } finally {
      setLoading(false);
    }
  }, [status, search]);

  useEffect(() => {
    const timer = setTimeout(() => void load(), 250);
    return () => clearTimeout(timer);
  }, [load]);

  async function retry(id: string) {
    if (!window.confirm('Retry this failed email? Consent and suppression are checked again before delivery.')) return;
    setError('');
    setNotice('');
    try {
      await apiFetch(`/email/messages/${id}/retry`, { method: 'POST', body: '{}' });
      setNotice('Message queued for retry.');
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to retry message.');
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Email / History"
        title="Sending history"
        subtitle="Queued, sent, delivered, bounced, and failed messages with provider errors."
        actions={<Link className="btn-secondary" href="/email"><ArrowLeft className="h-4 w-4" /> Email hub</Link>}
      />

      {error ? <Notice>{error}</Notice> : null}
      {notice ? <Notice kind="success">{notice}</Notice> : null}

      <div className="card-pad">
        <div className="mb-4 flex flex-wrap gap-3">
          <div className="relative min-w-56 flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
            <input
              className="input pl-9"
              placeholder="Search recipient or subject"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search email history"
            />
          </div>
          <select className="input w-48" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
            <option value="">All statuses</option>
            <option value="QUEUED">Queued</option>
            <option value="SENT">Sent</option>
            <option value="DELIVERED">Delivered</option>
            <option value="BOUNCED">Bounced</option>
            <option value="COMPLAINED">Complained</option>
            <option value="FAILED">Failed</option>
          </select>
        </div>

        {loading ? (
          <LoadingState label="Loading messages..." />
        ) : messages.length === 0 ? (
          <p className="text-[13px] text-slate-400">No messages match these filters.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Recipient</th><th>Subject</th><th>Campaign</th><th>Status</th><th>Sent</th><th /></tr>
              </thead>
              <tbody>
                {messages.map((message) => (
                  <tr key={message.id}>
                    <td>{message.toEmail}<div className="text-[12px] text-slate-500">{formatDateTime(message.createdAt)}</div></td>
                    <td className="max-w-xs truncate">{message.subject}</td>
                    <td>
                      {message.campaign ? (
                        <Link className="text-cyan-200 hover:underline" href={`/email/campaigns/${message.campaign.id}`}>
                          {message.campaign.name}
                        </Link>
                      ) : <span className="text-slate-500">Individual</span>}
                    </td>
                    <td>
                      <StatusBadge value={message.status} />
                      {message.error ? <div className="mt-1 max-w-[220px] truncate text-[12px] text-rose-300" title={message.error}>{message.error}</div> : null}
                      {message.events[0] ? <div className="mt-1 text-[12px] text-slate-500">Last event: {message.events[0].type.toLowerCase()}</div> : null}
                    </td>
                    <td className="text-[12px] text-slate-400">{message.sentAt ? formatDateTime(message.sentAt) : '—'}</td>
                    <td>
                      {message.status === 'FAILED' ? (
                        <button className="btn-secondary h-7 px-2 text-[12px]" type="button" onClick={() => void retry(message.id)}>
                          <RotateCcw className="h-3.5 w-3.5" /> Retry
                        </button>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
