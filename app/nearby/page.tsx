import type { Metadata } from 'next';
import { NearbyExplorer } from '@/components/books/NearbyExplorer';

export const metadata: Metadata = {
  title: 'Books Nearby',
};

export default function NearbyPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-navy sm:text-3xl">Find Books Nearby</h1>
        <p className="mt-1 text-sm text-muted">
          Discover affordable textbooks around your campus or neighborhood with PostGIS distance
          search and OpenStreetMap.
        </p>
      </div>

      <NearbyExplorer />
    </div>
  );
}
