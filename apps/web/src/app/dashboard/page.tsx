'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiFetch } from '@/lib/api';

type User = { id: string; name: string; email: string; role: string };

export default function DashboardPage() {
  const [user, setUser] = useState<User | null>(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ success: boolean; data: { user: User } }>('/auth/me')
      .then((res) => setUser(res.data.user))
      .catch(() => setMessage('Sign in to view your workspace.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-56 flex-col border-r border-line bg-white p-4 md:flex">
        <div className="mb-6 text-base font-semibold">Nexora CRM</div>
        <nav className="space-y-1 text-sm">
          <Link className="block rounded-md bg-brand-soft px-3 py-2 text-brand" href="/dashboard">Dashboard</Link>
          <span className="block cursor-not-allowed px-3 py-2 text-muted">Leads</span>
          <span className="block cursor-not-allowed px-3 py-2 text-muted">Contacts</span>
          <span className="block cursor-not-allowed px-3 py-2 text-muted">Deals</span>
        </nav>
      </aside>
      <main className="flex-1 p-6">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1>Dashboard</h1>
            <p className="mt-1 text-xs text-muted">CRM overview</p>
          </div>
          <div className="text-right text-xs">
            {user ? (
              <>
                <div className="font-medium">{user.name}</div>
                <div className="text-muted">{user.role}</div>
              </>
            ) : (
              <Link className="text-brand hover:underline" href="/login">Sign in</Link>
            )}
          </div>
        </div>

        {loading && <div className="card p-6 text-sm text-muted">Loading workspace...</div>}
        {!loading && message && (
          <div className="card flex items-center justify-between p-6">
            <p className="text-sm text-muted">{message}</p>
            <Link className="btn-primary" href="/login">Go to login</Link>
          </div>
        )}
        {!loading && user && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="card p-4">
              <p className="text-xs text-muted">Signed in as</p>
              <p className="mt-1 text-lg font-semibold">{user.name}</p>
            </div>
            <div className="card p-4">
              <p className="text-xs text-muted">Role</p>
              <p className="mt-1 text-lg font-semibold">{user.role.replace('_', ' ')}</p>
            </div>
            <div className="card p-4">
              <p className="text-xs text-muted">Workspace</p>
              <p className="mt-1 text-lg font-semibold">Nexora</p>
            </div>
            <div className="card p-4">
              <p className="text-xs text-muted">Status</p>
              <p className="mt-1 text-lg font-semibold text-success">Connected</p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
