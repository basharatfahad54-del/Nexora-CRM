'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const router = useRouter();
  useEffect(() => { router.replace('/dashboard?auth=signin'); }, [router]);
  return (
    <main className="flex min-h-screen items-center justify-center bg-bg px-4">
      <div className="card p-6 text-center">
        <p className="text-[14px] text-slate-200">Opening sign in...</p>
        <p className="mt-2 text-[12px] text-slate-500">Use your workspace credentials to load live CRM data.</p>
      </div>
    </main>
  );
}
