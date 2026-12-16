'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, CheckCircle2, Download, Play, Save } from 'lucide-react';
import { apiFetch, ApiError, formatDateTime } from '@/lib/api';
import { LoadingState, Notice, PageHeader, StatusBadge } from '@/components/feature-ui';

type ImportRow = {
  id: string;
  rowNumber: number;
  rawData: Record<string, string>;
  normalizedData: Record<string, unknown>;
  status: string;
  errors: unknown;
  resolution: 'CREATE' | 'UPDATE' | 'SKIP';
  duplicateOfId: string | null;
  failureReason: string | null;
  target: string;
};
type Detail = {
  job: {
    id: string;
    fileName: string;
    status: string;
    totalRows: number;
    importedCount: number;
    failedCount: number;
    skippedCount: number;
    duplicateCount: number;
    aiSuggested: boolean;
    error: string | null;
    createdAt: string;
  };
  mapping: Record<string, string>;
  columns: string[];
  summary: Record<string, number>;
  rows: { data: ImportRow[]; meta: { page: number; pageSize: number; total: number; totalPages: number } };
};
type ErrorRow = { rowNumber: number; status: string; errors: unknown; failureReason: string | null; rawData: Record<string, string> };

const FIELDS = [
  ['', 'Ignore this column'],
  ['name', 'Full name / record name'],
  ['firstName', 'First name'],
  ['lastName', 'Last name'],
  ['email', 'Email address'],
  ['phone', 'Phone number'],
  ['company', 'Company name'],
  ['jobTitle', 'Job title'],
  ['source', 'Lead source'],
  ['status', 'Lead status'],
  ['priority', 'Lead priority'],
  ['amount', 'Deal value'],
  ['website', 'Website'],
  ['industry', 'Industry'],
  ['notes', 'Notes'],
] as const;

function errorMessages(value: unknown): string[] {
  if (Array.isArray(value)) return value.map((item) => String(item));
  if (typeof value === 'string' && value) return [value];
  return [];
}

function csvCell(value: unknown): string {
  const text = value === null || value === undefined ? '' : String(value);
  return `"${text.replaceAll('"', '""')}"`;
}

export default function ImportDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [detail, setDetail] = useState<Detail | null>(null);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [target, setTarget] = useState('LEAD');
  const [resolutions, setResolutions] = useState<Record<string, ImportRow['resolution']>>({});
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [executing, setExecuting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const query = new URLSearchParams({ page: String(page), pageSize: '50' });
      if (statusFilter) query.set('status', statusFilter);
      const response = await apiFetch<{ success: boolean; data: Detail }>(`/imports/${id}?${query.toString()}`);
      setDetail(response.data);
      setMapping(response.data.mapping);
      const firstRow = response.data.rows.data[0];
      if (firstRow?.target) setTarget(firstRow.target);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load import job.');
    } finally {
      setLoading(false);
    }
  }, [id, page, statusFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (detail?.job.status !== 'PROCESSING') return;
    const timer = setInterval(() => void load(), 2000);
    return () => clearInterval(timer);
  }, [detail?.job.status, load]);

  async function saveMapping() {
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await apiFetch(`/imports/${id}/mapping`, {
        method: 'PATCH',
        body: JSON.stringify({ target, mapping }),
      });
      setNotice('Mapping saved. Rows were revalidated.');
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to save mapping.');
    } finally {
      setSaving(false);
    }
  }

  async function execute() {
    if (!window.confirm('Import the approved rows now? Existing records may be updated where UPDATE is selected.')) return;
    setExecuting(true);
    setError('');
    try {
      await apiFetch(`/imports/${id}/execute`, {
        method: 'POST',
        body: JSON.stringify({ resolutions }),
      });
      setNotice('Import started. Row results will refresh automatically.');
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to execute import.');
    } finally {
      setExecuting(false);
    }
  }

  async function downloadErrors() {
    setError('');
    try {
      const response = await apiFetch<{ success: boolean; data: ErrorRow[] }>(`/imports/${id}/errors`);
      const lines = [
        ['row', 'status', 'errors', 'raw_data'].map(csvCell).join(','),
        ...response.data.map((row) =>
          [
            row.rowNumber,
            row.status,
            [...errorMessages(row.errors), row.failureReason].filter(Boolean).join('; '),
            JSON.stringify(row.rawData),
          ]
            .map(csvCell)
            .join(','),
        ),
      ];
      const url = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' }));
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `${detail?.job.fileName ?? 'import'}-errors.csv`;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to build error report.');
    }
  }

  if (loading && !detail) return <LoadingState label="Loading import preview..." />;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Smart Import"
        title={detail?.job.fileName ?? 'Import detail'}
        subtitle={`Created ${detail ? formatDateTime(detail.job.createdAt) : ''} · ${detail?.job.totalRows ?? 0} staged rows`}
        actions={
          <>
            <Link className="btn-secondary" href="/imports"><ArrowLeft className="h-4 w-4" /> Back</Link>
            <button className="btn-secondary" type="button" onClick={() => void downloadErrors()}>
              <Download className="h-4 w-4" /> Error report
            </button>
            <button
              className="btn-primary"
              type="button"
              onClick={() => void execute()}
              disabled={executing || !detail || detail.job.status === 'PROCESSING' || detail.job.status === 'COMPLETED'}
            >
              <Play className="h-4 w-4" /> {executing ? 'Starting...' : 'Import approved rows'}
            </button>
          </>
        }
      />

      {error ? <Notice>{error}</Notice> : null}
      {notice ? <Notice kind="success">{notice}</Notice> : null}
      {detail?.job.error ? <Notice>{detail.job.error}</Notice> : null}

      {detail ? (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-6">
            {[
              ['Total rows', detail.summary.total],
              ['Valid', detail.summary.valid],
              ['Invalid', detail.summary.invalid],
              ['Duplicates', detail.summary.duplicate],
              ['Imported', detail.summary.imported],
              ['Skipped / failed', (detail.summary.skipped ?? 0) + (detail.summary.failed ?? 0)],
            ].map(([label, value]) => (
              <div className="card-pad" key={String(label)}>
                <p className="kpi-label">{label}</p>
                <p className="mt-1 text-[20px] font-semibold text-white">{value ?? 0}</p>
              </div>
            ))}
          </div>

          <div className="card-pad">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-[15px] font-semibold text-white">Column mapping</h2>
                <p className="text-[12px] text-slate-400">
                  {detail.job.aiSuggested ? 'AI suggested these mappings. Confirm unfamiliar headers before importing.' : 'Mappings were detected from common column names.'}
                </p>
              </div>
              <div className="flex items-end gap-2">
                <div>
                  <label className="label" htmlFor="import-target-detail">Import into</label>
                  <select id="import-target-detail" className="input w-40" value={target} onChange={(e) => setTarget(e.target.value)}>
                    <option value="LEAD">Leads</option>
                    <option value="CONTACT">Contacts</option>
                    <option value="COMPANY">Companies</option>
                  </select>
                </div>
                <button className="btn-secondary" type="button" onClick={() => void saveMapping()} disabled={saving}>
                  <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save mapping'}
                </button>
              </div>
            </div>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {detail.columns.map((column) => (
                <div key={column}>
                  <label className="label" htmlFor={`map-${column}`}>{column}</label>
                  <select
                    id={`map-${column}`}
                    className="input"
                    value={mapping[column] ?? ''}
                    onChange={(event) => setMapping({ ...mapping, [column]: event.target.value })}
                  >
                    {FIELDS.map(([value, label]) => (
                      <option key={value || 'ignore'} value={value}>{label}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>

          <div className="card-pad">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-[15px] font-semibold text-white">Preview and validation</h2>
                <p className="text-[12px] text-slate-400">Choose CREATE, UPDATE, or SKIP for each duplicate row.</p>
              </div>
              <select
                className="input w-48"
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(event.target.value);
                  setPage(1);
                }}
                aria-label="Filter rows by status"
              >
                <option value="">All statuses</option>
                <option value="VALID">Valid</option>
                <option value="INVALID">Invalid</option>
                <option value="DUPLICATE">Duplicate</option>
                <option value="IMPORTED">Imported</option>
                <option value="SKIPPED">Skipped</option>
                <option value="FAILED">Failed</option>
              </select>
            </div>

            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Row</th>
                    <th>Preview</th>
                    <th>Status</th>
                    <th>Validation</th>
                    <th>Resolution</th>
                  </tr>
                </thead>
                <tbody>
                  {detail.rows.data.map((row) => (
                    <tr key={row.id}>
                      <td className="text-[12px] text-slate-400">#{row.rowNumber}</td>
                      <td className="max-w-sm truncate">
                        {Object.values(row.rawData).filter(Boolean).slice(0, 3).join(' · ') || '—'}
                      </td>
                      <td><StatusBadge value={row.status} /></td>
                      <td>
                        {errorMessages(row.errors).length ? (
                          <ul className="list-inside list-disc text-[12px] text-rose-300">
                            {errorMessages(row.errors).map((message, index) => <li key={index}>{message}</li>)}
                          </ul>
                        ) : row.failureReason ? (
                          <span className="text-[12px] text-rose-300">{row.failureReason}</span>
                        ) : (
                          <span className="flex items-center gap-1 text-[12px] text-emerald-300">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Ready
                          </span>
                        )}
                      </td>
                      <td>
                        <select
                          className="input h-8 w-28 text-[12px]"
                          value={resolutions[row.id] ?? row.resolution}
                          onChange={(event) =>
                            setResolutions({ ...resolutions, [row.id]: event.target.value as ImportRow['resolution'] })
                          }
                          disabled={row.status === 'INVALID' || detail.job.status === 'COMPLETED'}
                        >
                          <option value="CREATE">Create</option>
                          <option value="UPDATE">Update</option>
                          <option value="SKIP">Skip</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {detail.rows.meta.totalPages > 1 ? (
              <div className="mt-4 flex items-center justify-between text-[12px] text-slate-400">
                <span>Page {detail.rows.meta.page} of {detail.rows.meta.totalPages}</span>
                <div className="flex gap-2">
                  <button className="btn-secondary h-8" type="button" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
                  <button className="btn-secondary h-8" type="button" disabled={page >= detail.rows.meta.totalPages} onClick={() => setPage(page + 1)}>Next</button>
                </div>
              </div>
            ) : null}
          </div>
        </>
      ) : null}
    </div>
  );
}
