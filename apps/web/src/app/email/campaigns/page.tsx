'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Megaphone, Plus } from 'lucide-react';
import { apiFetch, ApiError, formatDateTime } from '@/lib/api';
import { EmptyState, LoadingState, Notice, PageHeader, StatusBadge } from '@/components/feature-ui';

type Campaign = {
  id: string;
  name: string;
  status: string;
  recipientType: string;
  totalRecipients: number;
  sentCount: number;
  failedCount: number;
  skippedCount: number;
  createdAt: string;
  createdBy: { name: string };
  _count: { recipients: number };
};

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await apiFetch<{ success: boolean; data: Campaign[] }>('/email/campaigns?pageSize=100');
      setCampaigns(response.data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load campaigns.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Email / Campaigns"
        title="Campaigns"
        subtitle="Create recipient lists, preview personalization, and approve sends explicitly."
        actions={
          <>
            <Link className="btn-secondary" href="/email"><ArrowLeft className="h-4 w-4" /> Email hub</Link>
            <Link className="btn-primary" href="/email/campaigns/new"><Plus className="h-4 w-4" /> New campaign</Link>
          </>
        }
      />

      {error ? <Notice>{error}</Notice> : null}

      <div className="card-pad">
        {loading ? (
          <LoadingState label="Loading campaigns..." />
        ) : campaigns.length === 0 ? (
          <EmptyState
            title="No campaigns yet"
            description="Build a campaign from consented leads or contacts and review every personalized preview before approval."
            action={<Link className="btn-primary" href="/email/campaigns/new"><Megaphone className="h-4 w-4" /> Create campaign</Link>}
          />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Campaign</th>
                  <th>Status</th>
                  <th>Recipients</th>
                  <th>Sent</th>
                  <th>Failed / skipped</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {campaigns.map((campaign) => (
                  <tr key={campaign.id}>
                    <td>
                      <Link className="text-cyan-200 hover:underline" href={`/email/campaigns/${campaign.id}`}>
                        {campaign.name}
                      </Link>
                      <div className="text-[12px] text-slate-500">{campaign.recipientType.toLowerCase()} · {campaign.createdBy.name}</div>
                    </td>
                    <td><StatusBadge value={campaign.status} /></td>
                    <td>{campaign.totalRecipients}</td>
                    <td>{campaign.sentCount}</td>
                    <td>{campaign.failedCount} / {campaign.skippedCount}</td>
                    <td className="text-[12px] text-slate-400">{formatDateTime(campaign.createdAt)}</td>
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
