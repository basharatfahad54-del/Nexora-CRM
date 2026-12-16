'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Mail, Shield, User } from 'lucide-react';
import { ApiError, apiFetch } from '@/lib/api';

type ProfileUser = { id: string; name: string; email: string; role: string };
type AuthResponse = { data?: ProfileUser | { user?: ProfileUser } };

export default function ProfilePage() {
  const [user, setUser] = useState<ProfileUser | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'unauthenticated' | 'error'>('loading');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    apiFetch<AuthResponse>('/auth/me')
      .then((response) => {
        const result = response.data;
        const profile = result && 'id' in result ? result : result?.user;
        if (active) {
          setUser(profile || null);
          setStatus(profile ? 'ready' : 'unauthenticated');
        }
      })
      .catch((err: unknown) => {
        if (!active) return;
        if (err instanceof ApiError && err.status === 401) {
          setStatus('unauthenticated');
        } else {
          setError(err instanceof Error ? err.message : 'Unable to load account details.');
          setStatus('error');
        }
      });
    return () => { active = false; };
  }, []);

  return (
    <div className="space-y-5">
      <div className="page-header">
        <div>
          <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-cyan-300/80">Workspace</p>
          <h1 className="page-title mt-1">Profile</h1>
          <p className="page-sub">Your account details and workspace role.</p>
        </div>
      </div>
      {status === 'loading' && <div className="card p-6 text-[13px] text-slate-400" role="status">Loading account details...</div>}
      {status === 'unauthenticated' && (
        <div className="card flex flex-col items-center px-6 py-14 text-center">
          <h2 className="text-[15px] font-semibold text-white">Sign in to view your profile</h2>
          <p className="mt-1 text-[13px] text-slate-400">Account details are only shown for an authenticated user.</p>
          <Link href="/login" className="btn-primary mt-4">Sign in</Link>
        </div>
      )}
      {status === 'error' && <div className="card p-6 text-[13px] text-rose-300" role="alert">{error}</div>}
      {status === 'ready' && user && (
        <div className="grid gap-4 xl:grid-cols-[320px_1fr]">
          <div className="card p-6 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400/30 to-violet-400/30 text-[18px] font-semibold text-white ring-1 ring-white/10">
              {user.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}
            </div>
            <h2 className="mt-4 text-[18px] font-semibold text-white">{user.name}</h2>
            <p className="mt-1 text-[13px] text-slate-400">{user.email}</p>
            <div className="mt-3 flex justify-center">
              <span className="badge badge-cyan"><Shield className="h-3 w-3" />{user.role.replace('_', ' ')}</span>
            </div>
          </div>
          <div className="card space-y-4 p-5">
            <h2 className="text-[16px] font-semibold text-white">Account information</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className="label">Full name</label><div className="input flex items-center gap-2"><User className="h-4 w-4 text-slate-500" /><span>{user.name}</span></div></div>
              <div><label className="label">Email</label><div className="input flex items-center gap-2"><Mail className="h-4 w-4 text-slate-500" /><span>{user.email}</span></div></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
