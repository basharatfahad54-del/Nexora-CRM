export class ApiError extends Error {
  status: number;
  path?: string;
  constructor(message: string, status: number, path?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.path = path;
  }
}

export const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:4000/v1';
export const AUTH_REQUIRED_EVENT = 'nexora:auth-required';
const AUTH_REQUIRED_MESSAGE = 'Sign in to view live data.';

const AUTH_ENDPOINTS = new Set(['/auth/login', '/auth/register']);

function friendlyErrorMessage(status: number, message: string): string {
  if (status === 401 && message.toLowerCase() === 'unauthorized') return AUTH_REQUIRED_MESSAGE;
  return message;
}

export function isUnauthorizedError(err: unknown): boolean {
  return err instanceof ApiError && err.status === 401;
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const isFormData = typeof FormData !== 'undefined' && init?.body instanceof FormData;
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    credentials: 'include',
    headers: {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(init?.headers || {}),
    },
  });
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    const rawMessage = json?.error?.message || json?.message || `Request failed (${res.status})`;
    const message = friendlyErrorMessage(res.status, rawMessage);
    if (res.status === 401 && !AUTH_ENDPOINTS.has(path) && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(AUTH_REQUIRED_EVENT, { detail: { path } }));
    }
    throw new ApiError(message, res.status, path);
  }
  return json as T;
}

export function formatCurrency(amount: number, currency = 'USD') {
  try { return new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount); }
  catch { return `${currency} ${amount.toLocaleString()}`; }
}
export function formatDate(value?: string | null) {
  if (!value) return '?';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '?';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
export function formatDateTime(value?: string | null) {
  if (!value) return '?';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '?';
  return d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}
export function relativeTime(value?: string | null) {
  if (!value) return '?';
  const d = new Date(value).getTime();
  const diff = Date.now() - d;
  const mins = Math.round(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.round(hrs / 24);
  return `${days}d ago`;
}
export function initials(name?: string | null) {
  if (!name) return '?';
  return name.split(' ').filter(Boolean).map(p => p[0]).slice(0,2).join('').toUpperCase();
}
