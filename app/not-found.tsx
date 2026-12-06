import Link from 'next/link';
import { BookOpen } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-20 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-soft text-primary">
        <BookOpen className="h-7 w-7" />
      </div>
      <h1 className="mt-5 text-2xl font-bold text-navy">Page or book not found</h1>
      <p className="mt-2 text-sm text-muted">
        This listing may have been sold, archived, or moved. Explore other books nearby.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          href="/marketplace"
          className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          Browse Marketplace
        </Link>
        <Link
          href="/nearby"
          className="rounded-xl border border-border bg-surface px-5 py-2.5 text-sm font-semibold text-navy hover:bg-background"
        >
          Find Nearby
        </Link>
      </div>
    </div>
  );
}
