import type { Metadata } from 'next';
import { Suspense } from 'react';
import { NearbyExplorer } from '@/components/books/NearbyExplorer';

export const metadata: Metadata = {
  title: 'Books Nearby',
};

async function NearbyContent({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = '' } = await searchParams;
  return <NearbyExplorer initialQuery={q} />;
}

export default function NearbyPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-navy sm:text-3xl">Find Books Near You</h1>
        <p className="mt-1 text-sm text-muted">
          Enter a book title, enable location or search any area, and filter from 500 m to 100 km on
          OpenStreetMap.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="h-96 animate-pulse rounded-2xl border border-border bg-surface" />
        }
      >
        <NearbyContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
