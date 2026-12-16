'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FileSpreadsheet, Upload, RefreshCw } from 'lucide-react';
import { apiFetch, ApiError, formatDateTime } from '@/lib/api';
import { EmptyState, LoadingState, Notice, PageHeader, StatusBadge } from '@/components/feature-ui';

type ImportJob = {
  id: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  status: string;
  totalRows: number;
  importedCount: number;
  failedCount: number;
  skippedCount: number;
  duplicateCount: number;
  aiSuggested: boolean;
  createdAt: string;
};
type ListResponse = { success: boolean; data: ImportJob[] };
type UploadResponse = { success: boolean; data: { job: ImportJob } };

export default function ImportsPage() {
  const router = useRouter();
  const [jobs, setJobs] = useState<ImportJob[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [target, setTarget] = useState<'LEAD' | 'CONTACT' | 'COMPANY'>('LEAD');
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await apiFetch<ListResponse>('/imports');
      setJobs(response.data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load import history.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function upload(event: React.FormEvent) {
    event.preventDefault();
    if (!file) {
      setError('Choose a CSV or XLSX file first.');
      return;
    }
    setUploading(true);
    setError('');
    try {
      const form = new FormData();
      form.append('file', file);
      form.append('target', target);
      const response = await apiFetch<UploadResponse>('/imports/upload', {
        method: 'POST',
        body: form,
      });
      router.push(`/imports/${response.data.job.id}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="CRM / Data"
        title="Smart Import"
        subtitle="Upload CSV or XLSX records, review detected fields, then import approved rows."
        actions={
          <>
            <Link className="btn-secondary" href="/email/generate">
              Generate emails
            </Link>
            <button className="btn-ghost" type="button" onClick={() => void load()} disabled={loading}>
              <RefreshCw className="h-4 w-4" /> Refresh
            </button>
          </>
        }
      />

      {error ? <Notice>{error}</Notice> : null}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <form className="card-pad space-y-4" onSubmit={upload}>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-400/10 text-cyan-300">
              <Upload className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-[15px] font-semibold text-white">Upload file</h2>
              <p className="text-[12px] text-slate-400">Maximum 10 MB and 5,000 rows.</p>
            </div>
          </div>

          <div>
            <label className="label" htmlFor="import-file">CSV or XLSX file</label>
            <input
              id="import-file"
              type="file"
              accept=".csv,.txt,.xlsx,.xls"
              className="input h-auto py-2"
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            />
          </div>

          <div>
            <label className="label" htmlFor="import-target">Import into</label>
            <select
              id="import-target"
              className="input"
              value={target}
              onChange={(event) => setTarget(event.target.value as typeof target)}
            >
              <option value="LEAD">Leads</option>
              <option value="CONTACT">Contacts</option>
              <option value="COMPANY">Companies</option>
            </select>
          </div>

          <button className="btn-primary w-full" type="submit" disabled={uploading}>
            {uploading ? 'Reading file...' : 'Detect columns and preview'}
          </button>
        </form>

        <div className="card-pad">
          <div className="mb-3 flex items-center gap-2">
            <FileSpreadsheet className="h-4 w-4 text-cyan-300" />
            <h2 className="text-[15px] font-semibold text-white">Import history</h2>
          </div>
          {loading ? (
            <LoadingState label="Loading imports..." />
          ) : jobs.length === 0 ? (
            <EmptyState
              title="No imports yet"
              description="Upload a file to detect columns and validate rows before anything is written to your CRM."
            />
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>File</th>
                    <th>Target</th>
                    <th>Rows</th>
                    <th>Status</th>
                    <th>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {jobs.map((job) => (
                    <tr key={job.id} className="cursor-pointer" onClick={() => router.push(`/imports/${job.id}`)}>
                      <td>
                        <Link className="text-cyan-200 hover:underline" href={`/imports/${job.id}`}>
                          {job.fileName}
                        </Link>
                        <div className="text-[12px] text-slate-500">{job.aiSuggested ? 'AI-assisted mapping' : 'Detected mapping'}</div>
                      </td>
                      <td>{job.fileType.toUpperCase()}</td>
                      <td>{job.totalRows}</td>
                      <td><StatusBadge value={job.status} /></td>
                      <td className="text-[12px] text-slate-400">{formatDateTime(job.createdAt)}</td>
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
