'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Ban, Plus } from 'lucide-react';
import { apiFetch, ApiError, formatDateTime } from '@/lib/api';
import { LoadingState, Notice, PageHeader, StatusBadge } from '@/components/feature-ui';

type Suppression = {
  id: string;
  email: string;
  reason: string;
  source: string | null;
  createdAt: string;
};

export default function SuppressionsPage() {
  const [items, setItems] = useState<Suppression[]>([]);
  const [email, setEmail] = useState('');
  const [reason, setReason] = useState('MANUAL');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await apiFetch<{ success: boolean; data: Suppression[] }>('/email/suppressions');
      setItems(response.data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load suppressions.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function add() {
    if (!email.trim()) {
      setError('Enter an email address.');
      return;
    }
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await apiFetch('/email/suppressions', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), reason }),
      });
      setEmail('');
      setNotice('Address added to the suppression list.');
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to add suppression.');
    } finally {
      setSaving(false);
    }
  }

  async function remove(item: Suppression) {
    if (!window.confirm(`Remove ${item.email} from the suppression list? Marketing consent is still required before sending.`)) return;
    setError('');
    try {
      await apiFetch(`/email/suppressions/${encodeURIComponent(item.email)}`, { method: 'DELETE' });
      setNotice(`${item.email} removed from suppressions.`);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to remove suppression.');
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Email / Compliance"
        title="Suppression list"
        subtitle="Unsubscribed, bounced, complained, and manually blocked addresses are never sent marketing email."
        actions={<Link className="btn-secondary" href="/email"><ArrowLeft className="h-4 w-4" /> Email hub</Link>}
      />

      {error ? <Notice>{error}</Notice> : null}
      {notice ? <Notice kind="success">{notice}</Notice> : null}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,0.6fr)_minmax(0,1.4fr)]">
        <form
          className="card-pad space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            void add();
          }}
        >
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-400/10 text-rose-300"><Ban className="h-4 w-4" /></div>
            <h2 className="text-[15px] font-semibold text-white">Add address</h2>
          </div>
          <div>
            <label className="label" htmlFor="suppression-email">Email</label>
            <input id="suppression-email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="blocked@example.com" />
          </div>
          <div>
            <label className="label" htmlFor="suppression-reason">Reason</label>
            <select id="suppression-reason" className="input" value={reason} onChange={(e) => setReason(e.target.value)}>
              <option value="MANUAL">Manual</option>
              <option value="UNSUBSCRIBED">Unsubscribed</option>
              <option value="BOUNCE">Bounce</option>
              <option value="COMPLAINT">Complaint</option>
            </select>
          </div>
          <button className="btn-primary w-full" type="submit" disabled={saving}>
            <Plus className="h-4 w-4" /> {saving ? 'Adding...' : 'Add to suppression list'}
          </button>
        </form>

        <div className="card-pad">
          {loading ? (
            <LoadingState label="Loading suppressions..." />
          ) : items.length === 0 ? (
            <p className="text-[13px] text-slate-400">No suppressed addresses.</p>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Email</th><th>Reason</th><th>Source</th><th>Created</th><th /></tr></thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.id}>
                      <td>{item.email}</td>
                      <td><StatusBadge value={item.reason} /></td>
                      <td className="text-[12px] text-slate-400">{item.source ?? '—'}</td>
                      <td className="text-[12px] text-slate-400">{formatDateTime(item.createdAt)}</td>
                      <td><button className="btn-secondary h-7 px-2 text-[12px]" type="button" onClick={() => void remove(item)}>Remove</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
