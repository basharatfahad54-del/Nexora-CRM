'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { MailCheck } from 'lucide-react';
import { apiFetch, ApiError } from '@/lib/api';
import { Notice } from '@/components/feature-ui';

export default function UnsubscribeContent() {
  const params = useSearchParams();
  const token = params.get('token') ?? '';
  const [email, setEmail] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) {
      setError('This unsubscribe link is missing its token.');
      return;
    }
    let active = true;
    apiFetch<{ success: boolean; data: string }>(`/email/unsubscribe?token=${encodeURIComponent(token)}`)
      .then((response) => {
        if (active) setEmail(response.data);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof ApiError ? err.message : 'Unable to unsubscribe.');
      });
    return () => {
      active = false;
    };
  }, [token]);

  if (error) {
    return (
      <div className="card-pad w-full">
        <Notice>{error}</Notice>
        <Link className="btn-secondary mt-4 w-full" href="/">
          Return to Nexora CRM
        </Link>
      </div>
    );
  }
  if (!email) {
    return (
      <div className="card-pad w-full text-[13px] text-slate-400">Confirming your unsubscribe request...</div>
    );
  }
  return (
    <div className="card-pad w-full text-center">
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-emerald-400/10 text-emerald-300 ring-1 ring-emerald-400/25">
        <MailCheck className="h-5 w-5" />
      </div>
      <h1 className="mt-4 text-[20px] font-semibold text-white">You are unsubscribed</h1>
      <p className="mt-2 text-[13px] text-slate-400">
        <span className="text-slate-200">{email}</span> will no longer receive marketing emails from Nexora CRM.
      </p>
      <Link className="btn-secondary mt-5" href="/">
        Return to Nexora CRM
      </Link>
    </div>
  );
}
