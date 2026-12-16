'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  Ban,
  History,
  LayoutTemplate,
  MailPlus,
  Megaphone,
  Sparkles,
} from 'lucide-react';
import { apiFetch, ApiError } from '@/lib/api';
import { Notice, PageHeader } from '@/components/feature-ui';

type Status = {
  email: { provider: string; providerConfigured: boolean; fromConfigured: boolean; supportedProviders: string[] };
  ai: { configured: boolean; model: string };
};

const cards = [
  {
    href: '/email/generate',
    icon: Sparkles,
    title: 'AI email generator',
    description: 'Draft grounded emails from CRM records, edit them, then approve a send.',
  },
  {
    href: '/email/campaigns',
    icon: Megaphone,
    title: 'Campaigns',
    description: 'Build recipient lists, preview personalization, approve, and send in queues.',
  },
  {
    href: '/email/templates',
    icon: LayoutTemplate,
    title: 'Templates',
    description: 'Manage introduction, follow-up, inquiry, and meeting-request templates.',
  },
  {
    href: '/email/history',
    icon: History,
    title: 'Sending history',
    description: 'Track queued, sent, delivered, bounced, and failed messages.',
  },
  {
    href: '/email/suppressions',
    icon: Ban,
    title: 'Suppressions',
    description: 'Review unsubscribes, bounces, complaints, and manually blocked addresses.',
  },
];

export default function EmailPage() {
  const [status, setStatus] = useState<Status | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    apiFetch<{ success: boolean; data: Status }>('/email/status')
      .then((response) => {
        if (active) setStatus(response.data);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof ApiError ? err.message : 'Unable to load email configuration.');
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Insights / Communication"
        title="Email"
        subtitle="Generate, approve, send, and track customer email from one workspace."
        actions={<Link className="btn-primary" href="/email/generate"><MailPlus className="h-4 w-4" /> Compose email</Link>}
      />

      {error ? <Notice>{error}</Notice> : null}

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="card-pad">
          <p className="kpi-label">Email provider</p>
          <p className="mt-2 text-[15px] font-semibold text-white">{status?.email.provider ?? 'Checking...'}</p>
          <p className="mt-1 text-[12px] text-slate-400">
            {status
              ? status.email.providerConfigured && status.email.fromConfigured
                ? 'Configured and ready'
                : 'Server configuration required'
              : 'Checking configuration'}
          </p>
        </div>
        <div className="card-pad">
          <p className="kpi-label">AI drafting</p>
          <p className="mt-2 text-[15px] font-semibold text-white">{status?.ai.configured ? 'Enabled' : 'Not configured'}</p>
          <p className="mt-1 text-[12px] text-slate-400">{status?.ai.model ?? 'OPENAI_API_KEY is server-side'}</p>
        </div>
        <div className="card-pad">
          <p className="kpi-label">Consent model</p>
          <p className="mt-2 text-[15px] font-semibold text-white">Explicit opt-in</p>
          <p className="mt-1 text-[12px] text-slate-400">Every send re-checks consent and suppression.</p>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => (
          <Link className="card card-pad glass-hover group" href={card.href} key={card.href}>
            <div className="flex items-start justify-between">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-400/10 text-violet-300">
                <card.icon className="h-4 w-4" />
              </div>
              <ArrowUpRight className="h-4 w-4 text-slate-500 transition group-hover:text-cyan-300" />
            </div>
            <h2 className="mt-3 text-[15px] font-semibold text-white">{card.title}</h2>
            <p className="mt-1 text-[13px] text-slate-400">{card.description}</p>
          </Link>
        ))}
      </div>

      {status && !status.email.providerConfigured ? (
        <Notice kind="info">
          Sending is disabled until the server has EMAIL_PROVIDER, a provider API key, and EMAIL_FROM configured. Drafts and previews remain available.
        </Notice>
      ) : null}
    </div>
  );
}
