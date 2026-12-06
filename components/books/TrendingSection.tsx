import Link from 'next/link';
import { ArrowRight, Flame } from 'lucide-react';
import { BookCard } from '@/components/books/BookCard';
import type { BookListingCard } from '@/types/domain';

interface TrendingSectionProps {
  listings: BookListingCard[];
  isPreview?: boolean;
  columns?: 3 | 4;
  showSeeAll?: boolean;
}

export function TrendingSection({
  listings,
  isPreview = false,
  columns = 4,
  showSeeAll = true,
}: TrendingSectionProps) {
  if (listings.length === 0) return null;

  const gridCols =
    columns === 3
      ? 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3'
      : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4';

  return (
    <div className="rounded-3xl border border-orange-200/80 bg-gradient-to-br from-orange-50/70 via-surface to-sky-50/40 p-5 sm:p-6">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white shadow-xs">
            <Flame className="h-4 w-4" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-extrabold tracking-tight text-navy sm:text-xl">
                Trending Books
              </h2>
              {isPreview && (
                <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-muted ring-1 ring-border">
                  Sample
                </span>
              )}
            </div>
            <p className="text-xs text-muted">
              Most viewed and saved reads across genres and classes
            </p>
          </div>
        </div>

        {showSeeAll && (
          <Link
            href="/marketplace?sort=trending"
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline sm:text-sm"
          >
            See all trending
            <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </div>

      <div className={`mt-5 grid gap-5 ${gridCols}`}>
        {listings.map((item) => (
          <BookCard key={`trending-${item.id}`} listing={item} isPreview={isPreview} />
        ))}
      </div>
    </div>
  );
}
