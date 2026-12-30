import { Suspense } from 'react';
import SitesClient from '@/components/SitesClient';

export default function SitesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] flex items-center justify-center text-[#94a3b8] text-sm">
          Lade mich.io Sites...
        </div>
      }
    >
      <SitesClient />
    </Suspense>
  );
}
