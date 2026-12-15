'use client';
import { Suspense } from 'react';
import { AppShell } from '@/components/layout/AppShell';
export default function LeadsLayout({ children }: { children: React.ReactNode }) {
  return <AppShell><Suspense fallback={<div className="p-6 text-[13px] text-slate-400">Loading leads...</div>}>{children}</Suspense></AppShell>;
}
