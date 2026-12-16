import { Plug } from 'lucide-react';

const integrations = [
  { name: 'Email', detail: 'Email synchronization is not available yet.', status: 'Planned' },
  { name: 'Google Calendar', detail: 'Calendar sync is not available yet.', status: 'Planned' },
  { name: 'Slack', detail: 'Slack notifications are not available yet.', status: 'Planned' },
  { name: 'Webhooks', detail: 'Outbound webhooks are not available yet.', status: 'Planned' },
  { name: 'AI provider', detail: 'Provider credentials must be configured on the server.', status: 'Server-side only' },
  { name: 'CSV import', detail: 'Data import is not available yet.', status: 'Planned' },
];

export default function IntegrationsPage() {
  return (
    <div className="space-y-5">
      <div className="page-header">
        <div>
          <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-cyan-300/80">Admin</p>
          <h1 className="page-title mt-1">Integrations</h1>
          <p className="page-sub">Provider connections and service configuration.</p>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {integrations.map((integration) => (
          <div key={integration.name} className="card p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-cyan-400/10 text-cyan-300 ring-1 ring-cyan-400/20">
                <Plug className="h-4 w-4" />
              </div>
              <span className="badge badge-gray">{integration.status}</span>
            </div>
            <h2 className="mt-4 text-[14px] font-semibold text-white">{integration.name}</h2>
            <p className="mt-1 text-[12px] leading-5 text-slate-400">{integration.detail}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
