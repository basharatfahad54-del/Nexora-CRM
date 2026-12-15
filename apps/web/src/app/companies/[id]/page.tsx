'use client';

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  Activity,
  ArrowLeft,
  Building2,
  CalendarDays,
  Clock3,
  Globe2,
  Handshake,
  ListTodo,
  Mail,
  MapPin,
  Phone,
  Users,
} from 'lucide-react';
import { ApiError, apiFetch, formatCurrency, formatDate, formatDateTime } from '@/lib/api';

type Page<T> = {
  data: T[];
  meta: { page: number; pageSize: number; total: number; totalPages: number };
};

type Company = {
  id: string;
  name: string;
  website: string | null;
  industry: string | null;
  phone: string | null;
  address: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  owner: { id: string; name: string; email: string } | null;
};

type Contact = {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  jobTitle: string | null;
  owner: { id: string; name: string } | null;
};

type Lead = {
  id: string;
  name: string;
  email: string | null;
  status: string;
  priority: string;
  createdAt: string;
  assignedTo: { id: string; name: string } | null;
};

type Deal = {
  id: string;
  title: string;
  amount: number | string | null;
  currencyCode: string;
  status: string;
  expectedCloseDate: string | null;
  createdAt: string;
  stage: { id: string; name: string; position: number };
  owner: { id: string; name: string } | null;
};

type Task = {
  id: string;
  title: string;
  description: string | null;
  dueAt: string | null;
  status: string;
  createdAt: string;
  assignedTo: { id: string; name: string };
};

type ActivityRecord = {
  id: string;
  type: string;
  subject: string | null;
  body: string | null;
  occurredAt: string;
  actor: { id: string; name: string } | null;
};

type Customer360 = {
  company: Company;
  contacts: Page<Contact>;
  leads: Page<Lead>;
  deals: Page<Deal>;
  tasks: Page<Task>;
  activities: Page<ActivityRecord>;
};

type Customer360Response = { success: boolean; data: Customer360 };

function mergePage<T extends { id: string }>(current: Page<T>, next: Page<T>): Page<T> {
  const seen = new Set(current.data.map((item) => item.id));
  return {
    ...next,
    data: [...current.data, ...next.data.filter((item) => !seen.has(item.id))],
  };
}

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) return 'Sign in to view this company.';
    if (error.status === 403) return 'You do not have permission to view this company.';
    if (error.status === 404) return 'This company could not be found.';
  }
  return error instanceof Error ? error.message : 'Unable to load company details.';
}

function readableStatus(value: string): string {
  return value.toLowerCase().replace(/_/g, ' ');
}

function safeWebsite(value: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value.startsWith('http') ? value : `https://${value}`);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : null;
  } catch {
    return null;
  }
}

function Section({
  title,
  count,
  icon,
  children,
}: {
  title: string;
  count: number;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="card overflow-hidden">
      <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-3.5">
        <h2 className="flex items-center gap-2 text-[14px] font-semibold text-slate-100">
          <span className="text-cyan-300">{icon}</span>
          {title}
        </h2>
        <span className="rounded-full bg-white/[0.05] px-2.5 py-1 text-[11px] text-slate-400">{count}</span>
      </div>
      {children}
    </section>
  );
}

function EmptySection({ label }: { label: string }) {
  return <p className="px-4 py-6 text-[13px] text-slate-500">No {label} linked to this company.</p>;
}

export default function CompanyCustomer360Page() {
  const params = useParams<{ id: string }>();
  const companyId = params.id;
  const [data, setData] = useState<Customer360 | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(
    async (requestedPage: number, append: boolean) => {
      if (append) setLoadingMore(true);
      else {
        setLoading(true);
        setData(null);
      }
      setError('');

      try {
        const query = new URLSearchParams({ page: String(requestedPage), pageSize: '10' });
        const response = await apiFetch<Customer360Response>(
          `/companies/${encodeURIComponent(companyId)}/customer-360?${query.toString()}`,
        );
        setData((current) => {
          if (!append || !current) return response.data;
          return {
            ...response.data,
            contacts: mergePage(current.contacts, response.data.contacts),
            leads: mergePage(current.leads, response.data.leads),
            deals: mergePage(current.deals, response.data.deals),
            tasks: mergePage(current.tasks, response.data.tasks),
            activities: mergePage(current.activities, response.data.activities),
          };
        });
        setPage(requestedPage);
      } catch (loadError) {
        setError(errorMessage(loadError));
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [companyId],
  );

  useEffect(() => {
    void load(1, false);
  }, [load]);

  const timeline = useMemo(() => {
    if (!data) return [];
    return [
      ...data.activities.data.map((item) => ({
        id: `activity-${item.id}`,
        happenedAt: item.occurredAt,
        title: item.subject || `${readableStatus(item.type)} activity`,
        detail: [item.body, item.actor ? `Recorded by ${item.actor.name}` : null].filter(Boolean).join(' · '),
        kind: readableStatus(item.type),
      })),
      ...data.tasks.data.map((task) => ({
        id: `task-${task.id}`,
        happenedAt: task.createdAt,
        title: task.title,
        detail: [
          `${readableStatus(task.status)} task`,
          task.dueAt ? `Due ${formatDate(task.dueAt)}` : null,
          `Assigned to ${task.assignedTo.name}`,
        ]
          .filter(Boolean)
          .join(' · '),
        kind: 'task',
      })),
    ].sort((a, b) => new Date(b.happenedAt).getTime() - new Date(a.happenedAt).getTime());
  }, [data]);

  const hasMore =
    data &&
    [data.contacts, data.leads, data.deals, data.tasks, data.activities].some(
      (section) => section.meta.totalPages > page,
    );
  const websiteUrl = safeWebsite(data?.company.website ?? null);

  return (
    <div className="space-y-5">
      <Link
        href="/companies"
        className="inline-flex items-center gap-2 text-[13px] text-slate-400 transition hover:text-cyan-200"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to companies
      </Link>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-[13px] text-rose-200"
        >
          {error}
          {data && (
            <button className="ml-3 underline underline-offset-2" onClick={() => void load(page + 1, true)}>
              Retry
            </button>
          )}
        </div>
      )}

      {loading ? (
        <div className="space-y-4" aria-label="Loading company details" aria-busy="true">
          <div className="card h-40 animate-pulse bg-white/[0.02]" />
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="card h-64 animate-pulse bg-white/[0.02]" />
            <div className="card h-64 animate-pulse bg-white/[0.02]" />
          </div>
        </div>
      ) : data ? (
        <>
          <header className="card p-5 md:p-6">
            <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-200 ring-1 ring-cyan-400/20">
                  <Building2 className="h-6 w-6" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-cyan-300/80">
                    Customer 360
                  </p>
                  <h1 className="mt-1 break-words text-[24px] font-semibold tracking-tight text-white">
                    {data.company.name}
                  </h1>
                  <p className="mt-1 text-[13px] text-slate-400">
                    {data.company.industry || 'Company account'}
                    {data.company.owner ? ` · Owned by ${data.company.owner.name}` : ''}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {[
                  { label: 'Contacts', value: data.contacts.meta.total, icon: <Users className="h-4 w-4" /> },
                  { label: 'Leads', value: data.leads.meta.total, icon: <Activity className="h-4 w-4" /> },
                  { label: 'Deals', value: data.deals.meta.total, icon: <Handshake className="h-4 w-4" /> },
                ].map((stat) => (
                  <div key={stat.label} className="min-w-[88px] rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2">
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                      <span className="text-cyan-300">{stat.icon}</span>
                      {stat.label}
                    </div>
                    <p className="mt-1 text-[17px] font-semibold tabular-nums text-slate-100">{stat.value}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-5 grid gap-x-6 gap-y-3 border-t border-white/[0.06] pt-4 text-[13px] sm:grid-cols-2 lg:grid-cols-4">
              {data.company.phone && (
                <div className="flex min-w-0 items-center gap-2 text-slate-300">
                  <Phone className="h-4 w-4 shrink-0 text-slate-500" />
                  <span className="truncate">{data.company.phone}</span>
                </div>
              )}
              {data.company.address && (
                <div className="flex min-w-0 items-center gap-2 text-slate-300">
                  <MapPin className="h-4 w-4 shrink-0 text-slate-500" />
                  <span className="truncate">{data.company.address}</span>
                </div>
              )}
              {websiteUrl && (
                <a
                  href={websiteUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex min-w-0 items-center gap-2 text-cyan-300 hover:text-cyan-200"
                >
                  <Globe2 className="h-4 w-4 shrink-0" />
                  <span className="truncate">{data.company.website}</span>
                </a>
              )}
              <div className="flex items-center gap-2 text-slate-400">
                <CalendarDays className="h-4 w-4 shrink-0 text-slate-500" />
                Added {formatDate(data.company.createdAt)}
              </div>
            </div>
            {data.company.notes && (
              <p className="mt-4 whitespace-pre-wrap border-t border-white/[0.06] pt-4 text-[13px] leading-6 text-slate-400">
                {data.company.notes}
              </p>
            )}
          </header>

          <div className="grid gap-4 xl:grid-cols-2">
            <Section title="Contacts" count={data.contacts.meta.total} icon={<Users className="h-4 w-4" />}>
              {data.contacts.data.length === 0 ? (
                <EmptySection label="contacts" />
              ) : (
                <ul className="divide-y divide-white/[0.05]">
                  {data.contacts.data.map((contact) => (
                    <li key={contact.id} className="px-4 py-3">
                      <p className="text-[13px] font-medium text-slate-100">
                        {contact.firstName} {contact.lastName}
                      </p>
                      <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-slate-400">
                        {contact.jobTitle && <span>{contact.jobTitle}</span>}
                        {contact.email && (
                          <span className="inline-flex items-center gap-1">
                            <Mail className="h-3 w-3" />
                            {contact.email}
                          </span>
                        )}
                        {contact.phone && <span>{contact.phone}</span>}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </Section>

            <Section title="Leads" count={data.leads.meta.total} icon={<Activity className="h-4 w-4" />}>
              {data.leads.data.length === 0 ? (
                <EmptySection label="leads" />
              ) : (
                <ul className="divide-y divide-white/[0.05]">
                  {data.leads.data.map((lead) => (
                    <li key={lead.id} className="flex items-center justify-between gap-3 px-4 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-medium text-slate-100">{lead.name}</p>
                        <p className="mt-1 truncate text-[12px] text-slate-400">
                          {lead.email || 'No email'} · {lead.assignedTo?.name || 'Unassigned'}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-blue-400/10 px-2.5 py-1 text-[11px] capitalize text-blue-200">
                        {readableStatus(lead.status)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Section>

            <Section title="Deals" count={data.deals.meta.total} icon={<Handshake className="h-4 w-4" />}>
              {data.deals.data.length === 0 ? (
                <EmptySection label="deals" />
              ) : (
                <ul className="divide-y divide-white/[0.05]">
                  {data.deals.data.map((deal) => (
                    <li key={deal.id} className="flex items-center justify-between gap-3 px-4 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-medium text-slate-100">{deal.title}</p>
                        <p className="mt-1 truncate text-[12px] text-slate-400">
                          {deal.stage.name} · {deal.owner?.name || 'Unassigned'}
                          {deal.expectedCloseDate ? ` · Close ${formatDate(deal.expectedCloseDate)}` : ''}
                        </p>
                      </div>
                      <span className="shrink-0 text-[13px] font-medium tabular-nums text-cyan-200">
                        {deal.amount == null ? '—' : formatCurrency(Number(deal.amount), deal.currencyCode)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Section>

            <Section title="Tasks" count={data.tasks.meta.total} icon={<ListTodo className="h-4 w-4" />}>
              {data.tasks.data.length === 0 ? (
                <EmptySection label="tasks" />
              ) : (
                <ul className="divide-y divide-white/[0.05]">
                  {data.tasks.data.map((task) => (
                    <li key={task.id} className="flex items-start justify-between gap-3 px-4 py-3">
                      <div className="min-w-0">
                        <p className="text-[13px] font-medium text-slate-100">{task.title}</p>
                        <p className="mt-1 text-[12px] text-slate-400">
                          {task.assignedTo.name}
                          {task.dueAt ? ` · Due ${formatDate(task.dueAt)}` : ''}
                        </p>
                      </div>
                      <span className="shrink-0 text-[11px] capitalize text-slate-400">
                        {readableStatus(task.status)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Section>
          </div>

          <Section title="Activity timeline" count={timeline.length} icon={<Clock3 className="h-4 w-4" />}>
            {timeline.length === 0 ? (
              <EmptySection label="activity" />
            ) : (
              <ol className="divide-y divide-white/[0.05]">
                {timeline.map((item) => (
                  <li key={item.id} className="flex gap-3 px-4 py-3.5">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-cyan-400/10 text-cyan-200">
                      {item.kind === 'task' ? <ListTodo className="h-3.5 w-3.5" /> : <CalendarDays className="h-3.5 w-3.5" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-medium text-slate-100">{item.title}</p>
                      {item.detail && <p className="mt-1 whitespace-pre-wrap text-[12px] leading-5 text-slate-400">{item.detail}</p>}
                    </div>
                    <time className="shrink-0 text-[11px] text-slate-500">{formatDateTime(item.happenedAt)}</time>
                  </li>
                ))}
              </ol>
            )}
          </Section>

          {hasMore && (
            <div className="flex justify-center">
              <button
                type="button"
                className="btn-secondary"
                disabled={loadingMore}
                onClick={() => void load(page + 1, true)}
              >
                {loadingMore ? 'Loading…' : 'Load more related records'}
              </button>
            </div>
          )}
        </>
      ) : (
        !error && <p className="card p-6 text-[13px] text-slate-400">Company details are unavailable.</p>
      )}
    </div>
  );
}
