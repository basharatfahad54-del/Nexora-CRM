import { Suspense } from 'react';
import UnsubscribeContent from './UnsubscribeContent';

export default function UnsubscribePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-lg items-center px-5">
      <Suspense fallback={<div className="card-pad w-full text-[13px] text-slate-400">Loading unsubscribe page...</div>}>
        <UnsubscribeContent />
      </Suspense>
    </main>
  );
}
