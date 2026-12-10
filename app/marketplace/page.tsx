import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { Compass, MapPin, Search, SlidersHorizontal, X } from 'lucide-react';
import { BookCard } from '@/components/books/BookCard';
import { TrendingSection } from '@/components/books/TrendingSection';
import { SAMPLE_LISTINGS } from '@/lib/data/sample-listings';
import { getTrendingListings } from '@/lib/data/trending';
import { createClient } from '@/lib/supabase/server';
import {
  BOARD_OPTIONS,
  BOOK_CATEGORIES,
  EDUCATION_LEVEL_OPTIONS,
  LANGUAGE_OPTIONS,
  SUBJECT_OPTIONS,
} from '@/lib/validation/listing';
import { CONDITION_LABELS, type BookListingCard, type ListingCondition } from '@/types/domain';

export const metadata: Metadata = {
  title: 'Browse Books',
};

const PAGE_SIZE = 18;

interface MarketplaceSearchParams {
  q?: string;
  type?: string;
  category?: string;
  class?: string;
  board?: string;
  subject?: string;
  language?: string;
  condition?: string;
  max_price?: string;
  sort?: string;
  page?: string;
}

function buildUrl(
  base: MarketplaceSearchParams,
  overrides: Partial<MarketplaceSearchParams>,
): string {
  const merged: Record<string, string> = {};
  const combined = { ...base, ...overrides };
  for (const [k, v] of Object.entries(combined)) {
    if (v && v !== 'all') {
      merged[k] = v;
    }
  }
  const qs = new URLSearchParams(merged).toString();
  return qs ? `/marketplace?${qs}` : '/marketplace';
}

function FilterFormFields({
  query,
  type,
  category,
  classGrade,
  board,
  subject,
  language,
  condition,
  maxPrice,
  sort,
}: {
  query: string;
  type: string;
  category: string;
  classGrade: string;
  board: string;
  subject: string;
  language: string;
  condition: string;
  maxPrice: number | null;
  sort: string;
}) {
  return (
    <form method="GET" className="space-y-4">
      {type !== 'all' && <input type="hidden" name="type" value={type} />}

      <div>
        <label htmlFor="filter-q" className="block text-xs font-bold uppercase tracking-wider text-muted">
          Keyword / ISBN
        </label>
        <div className="relative mt-1.5">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            id="filter-q"
            type="text"
            name="q"
            defaultValue={query}
            placeholder="Title, author, ISBN..."
            className="h-10 w-full rounded-xl border border-border bg-background pl-9 pr-3 text-sm text-navy focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
          />
        </div>
      </div>

      <div>
        <label htmlFor="filter-category" className="block text-xs font-bold uppercase tracking-wider text-muted">
          Category / Genre
        </label>
        <select
          id="filter-category"
          name="category"
          defaultValue={category}
          className="mt-1.5 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-navy focus:border-primary focus:outline-none"
        >
          <option value="">All Categories</option>
          {BOOK_CATEGORIES.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="filter-class" className="block text-xs font-bold uppercase tracking-wider text-muted">
          Class / Reader Level
        </label>
        <select
          id="filter-class"
          name="class"
          defaultValue={classGrade}
          className="mt-1.5 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-navy focus:border-primary focus:outline-none"
        >
          <option value="">All Classes &amp; Levels</option>
          {EDUCATION_LEVEL_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="filter-board" className="block text-xs font-bold uppercase tracking-wider text-muted">
          Board / Format
        </label>
        <select
          id="filter-board"
          name="board"
          defaultValue={board}
          className="mt-1.5 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-navy focus:border-primary focus:outline-none"
        >
          <option value="">All Boards &amp; Formats</option>
          {BOARD_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="filter-subject" className="block text-xs font-bold uppercase tracking-wider text-muted">
          Subject / Topic
        </label>
        <select
          id="filter-subject"
          name="subject"
          defaultValue={subject}
          className="mt-1.5 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-navy focus:border-primary focus:outline-none"
        >
          <option value="">All Subjects</option>
          {SUBJECT_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label htmlFor="filter-lang" className="block text-xs font-bold uppercase tracking-wider text-muted">
            Language
          </label>
          <select
            id="filter-lang"
            name="language"
            defaultValue={language}
            className="mt-1.5 h-10 w-full rounded-xl border border-border bg-background px-2.5 text-xs text-navy focus:border-primary focus:outline-none"
          >
            <option value="">Any</option>
            {LANGUAGE_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-cond" className="block text-xs font-bold uppercase tracking-wider text-muted">
            Condition
          </label>
          <select
            id="filter-cond"
            name="condition"
            defaultValue={condition}
            className="mt-1.5 h-10 w-full rounded-xl border border-border bg-background px-2.5 text-xs text-navy focus:border-primary focus:outline-none"
          >
            <option value="">Any</option>
            {(Object.keys(CONDITION_LABELS) as ListingCondition[]).map((key) => (
              <option key={key} value={key}>
                {CONDITION_LABELS[key]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label htmlFor="filter-price" className="block text-xs font-bold uppercase tracking-wider text-muted">
            Max Price (₹)
          </label>
          <input
            id="filter-price"
            type="number"
            name="max_price"
            min={0}
            defaultValue={maxPrice ?? ''}
            placeholder="e.g. 500"
            className="mt-1.5 h-10 w-full rounded-xl border border-border bg-background px-3 text-xs text-navy focus:border-primary focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="filter-sort" className="block text-xs font-bold uppercase tracking-wider text-muted">
            Sort By
          </label>
          <select
            id="filter-sort"
            name="sort"
            defaultValue={sort}
            className="mt-1.5 h-10 w-full rounded-xl border border-border bg-background px-2.5 text-xs text-navy focus:border-primary focus:outline-none"
          >
            <option value="newest">Newest</option>
            <option value="trending">Trending</option>
            <option value="lowest_price">Price: Low</option>
            <option value="highest_price">Price: High</option>
          </select>
        </div>
      </div>

      <div className="flex gap-2 pt-2">
        <button
          type="submit"
          className="h-10 flex-1 rounded-xl bg-primary px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-primary-hover"
        >
          Apply Filters
        </button>
        <Link
          href="/marketplace"
          className="flex h-10 items-center justify-center rounded-xl border border-border px-3.5 text-xs font-semibold text-muted hover:border-navy hover:text-navy"
        >
          Reset
        </Link>
      </div>
    </form>
  );
}

async function MarketplaceContent({
  searchParams,
}: {
  searchParams: Promise<MarketplaceSearchParams>;
}) {
  const params = await searchParams;
  const query = params.q?.trim() ?? '';
  const type = params.type ?? 'all';
  const category = params.category ?? '';
  const classGrade = params.class ?? '';
  const board = params.board ?? '';
  const subject = params.subject ?? '';
  const language = params.language ?? '';
  const condition = params.condition ?? '';
  const maxPriceNum = params.max_price ? Number(params.max_price) : null;
  const maxPrice = maxPriceNum && !Number.isNaN(maxPriceNum) && maxPriceNum > 0 ? maxPriceNum : null;
  const sort = params.sort ?? 'newest';
  const page = Math.max(1, Number(params.page) || 1);
  const offset = (page - 1) * PAGE_SIZE;

  const supabase = await createClient();
  let listings: BookListingCard[] = [];
  let isSampleMode = false;

  const showTrendingSpotlight =
    !query &&
    type === 'all' &&
    !category &&
    !classGrade &&
    !board &&
    !subject &&
    !language &&
    !condition &&
    !maxPrice &&
    page === 1;

  const { listings: trendingListings, isPreview: trendingPreview } = showTrendingSpotlight
    ? await getTrendingListings(3)
    : { listings: [] as BookListingCard[], isPreview: false };

  if (supabase) {
    if (sort === 'trending' && showTrendingSpotlight) {
      const { listings: fullTrending } = await getTrendingListings(12);
      listings = fullTrending;
    } else {
      const { data, error } = await supabase.rpc('search_nearby_listings', {
        p_query: query || null,
        p_listing_type: type === 'all' ? null : type,
        p_class_grade: classGrade || null,
        p_board: board || null,
        p_condition: condition || null,
        p_max_price: maxPrice,
        p_sort: sort === 'trending' ? 'newest' : sort,
        p_limit: PAGE_SIZE,
        p_offset: offset,
        p_category: category || null,
        p_language: language || null,
        p_subject: subject || null,
      });
      if (!error && Array.isArray(data)) {
        listings = data as BookListingCard[];
      }
    }
  } else {
    isSampleMode = true;
    listings = SAMPLE_LISTINGS.filter((item) => {
      if (type !== 'all') {
        if (type === 'sale' || type === 'rent') {
          if (item.listing_type !== type && item.listing_type !== 'both') return false;
        } else if (item.listing_type !== type) {
          return false;
        }
      }
      if (category && (item.category ?? item.subject ?? '') !== category) {
        return false;
      }
      if (classGrade && (item.class_grade ?? '') !== classGrade) {
        return false;
      }
      if (board && (item.board ?? '') !== board) {
        return false;
      }
      if (subject && (item.subject ?? '') !== subject) {
        return false;
      }
      if (language && (item.language ?? 'English') !== language) {
        return false;
      }
      if (condition && item.condition !== condition) {
        return false;
      }
      if (maxPrice !== null && item.listing_type !== 'donate') {
        const effective = item.sale_price ?? item.rental_price ?? 0;
        if (effective > maxPrice) return false;
      }
      if (query) {
        const q = query.toLowerCase();
        const hay = `${item.title} ${item.author ?? ''} ${item.category ?? ''} ${item.subject ?? ''} ${item.class_grade ?? ''} ${item.board ?? ''} ${item.isbn ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sort === 'lowest_price') {
      listings = [...listings].sort(
        (a, b) => (a.sale_price ?? a.rental_price ?? 0) - (b.sale_price ?? b.rental_price ?? 0),
      );
    } else if (sort === 'highest_price') {
      listings = [...listings].sort(
        (a, b) => (b.sale_price ?? b.rental_price ?? 0) - (a.sale_price ?? a.rental_price ?? 0),
      );
    }
  }

  const activeChips: { label: string; clearHref: string }[] = [];
  if (query) activeChips.push({ label: `"${query}"`, clearHref: buildUrl(params, { q: undefined, page: undefined }) });
  if (category) activeChips.push({ label: category, clearHref: buildUrl(params, { category: undefined, page: undefined }) });
  if (classGrade) activeChips.push({ label: classGrade, clearHref: buildUrl(params, { class: undefined, page: undefined }) });
  if (board) activeChips.push({ label: board, clearHref: buildUrl(params, { board: undefined, page: undefined }) });
  if (subject) activeChips.push({ label: subject, clearHref: buildUrl(params, { subject: undefined, page: undefined }) });
  if (language) activeChips.push({ label: language, clearHref: buildUrl(params, { language: undefined, page: undefined }) });
  if (condition) {
    activeChips.push({
      label: CONDITION_LABELS[condition as ListingCondition] ?? condition,
      clearHref: buildUrl(params, { condition: undefined, page: undefined }),
    });
  }
  if (maxPrice) activeChips.push({ label: `Max ₹${maxPrice}`, clearHref: buildUrl(params, { max_price: undefined, page: undefined }) });

  const filterProps = {
    query,
    type,
    category,
    classGrade,
    board,
    subject,
    language,
    condition,
    maxPrice,
    sort,
  };

  return (
    <div className="mt-6 space-y-6">
      {/* Quick Transaction Mode Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'all', label: 'All Books' },
              { id: 'sale', label: 'Buy' },
              { id: 'rent', label: 'Rent' },
              { id: 'swap', label: 'Swap' },
              { id: 'donate', label: 'Free / Donate' },
            ] as const
          ).map((tab) => {
            const active = type === tab.id;
            return (
              <Link
                key={tab.id}
                href={buildUrl(params, { type: tab.id, page: undefined })}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-navy text-white shadow-xs'
                    : 'border border-border bg-surface text-navy-soft hover:border-primary hover:text-primary'
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>

        <p className="text-xs font-medium text-muted">
          Showing <span className="font-bold text-navy">{listings.length}</span>{' '}
          {listings.length === 1 ? 'book' : 'books'}
          {isSampleMode ? ' (Preview catalog)' : ''}
        </p>
      </div>

      {/* Mobile Collapsible Filters */}
      <details className="rounded-2xl border border-border bg-surface p-4 lg:hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-bold text-navy">
          <span className="inline-flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-primary" />
            Filters (Category, Class, Board, Subject, Price)
          </span>
          {activeChips.length > 0 && (
            <span className="rounded-full bg-primary-soft px-2 py-0.5 text-xs font-semibold text-primary">
              {activeChips.length} active
            </span>
          )}
        </summary>
        <div className="mt-4 border-t border-border pt-4">
          <FilterFormFields {...filterProps} />
        </div>
      </details>

      {/* Desktop Sidebar + Grid Layout */}
      <div className="grid gap-8 lg:grid-cols-12">
        <aside className="hidden lg:col-span-3 lg:block">
          <div className="sticky top-24 rounded-2xl border border-border bg-surface p-5 shadow-xs">
            <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
              <span className="inline-flex items-center gap-2 text-sm font-bold text-navy">
                <SlidersHorizontal className="h-4 w-4 text-primary" />
                Refine Books
              </span>
              {activeChips.length > 0 && (
                <Link href="/marketplace" className="text-xs font-semibold text-primary hover:underline">
                  Clear all
                </Link>
              )}
            </div>
            <Link
              href={query ? `/nearby?q=${encodeURIComponent(query)}` : '/nearby'}
              className="mb-4 flex items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50/70 px-3 py-2 text-xs font-semibold text-primary transition-colors hover:bg-red-100"
            >
              <MapPin className="h-3.5 w-3.5" />
              Filter by 500 m / 1 km distance →
            </Link>
            <FilterFormFields {...filterProps} />
          </div>
        </aside>

        <div className="lg:col-span-9">
          {activeChips.length > 0 && (
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-muted">Active:</span>
              {activeChips.map((chip) => (
                <Link
                  key={chip.label}
                  href={chip.clearHref}
                  className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary hover:bg-red-100"
                >
                  <span>{chip.label}</span>
                  <X className="h-3 w-3" />
                </Link>
              ))}
            </div>
          )}

          {showTrendingSpotlight && trendingListings.length > 0 && (
            <div className="mb-7">
              <TrendingSection
                listings={trendingListings}
                isPreview={trendingPreview}
                columns={3}
                showSeeAll={false}
              />
            </div>
          )}

          {isSampleMode && (
            <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-red-200/80 bg-red-50/70 px-4 py-2.5 text-xs text-navy">
              <span>
                <strong>Sample Preview:</strong> Connect your Supabase project in{' '}
                <code className="rounded bg-white px-1 py-0.5">.env.local</code> to load live
                reader listings.
              </span>
            </div>
          )}

          {listings.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-surface p-12 text-center">
              <p className="text-base font-bold text-navy">No matching books found</p>
              <p className="mt-1 text-sm text-muted">
                Try clearing a filter, or post a wanted request so nearby readers can reach out.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <Link
                  href="/marketplace"
                  className="inline-flex rounded-xl border border-border px-5 py-2.5 text-sm font-semibold text-navy hover:bg-background"
                >
                  Reset Filters
                </Link>
                <Link
                  href="/wanted"
                  className="inline-flex rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
                >
                  Post Wanted Request
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {listings.map((item) => (
                  <BookCard key={item.id} listing={item} isPreview={isSampleMode} />
                ))}
              </div>

              {!isSampleMode && (page > 1 || listings.length === PAGE_SIZE) && (
                <div className="mt-8 flex items-center justify-center gap-3">
                  {page > 1 && (
                    <Link
                      href={buildUrl(params, { page: String(page - 1) })}
                      className="rounded-xl border border-border bg-surface px-4 py-2 text-sm font-semibold text-navy hover:border-primary"
                    >
                      Previous
                    </Link>
                  )}
                  <span className="text-xs font-medium text-muted">Page {page}</span>
                  {listings.length === PAGE_SIZE && (
                    <Link
                      href={buildUrl(params, { page: String(page + 1) })}
                      className="rounded-xl border border-border bg-surface px-4 py-2 text-sm font-semibold text-navy hover:border-primary"
                    >
                      Next
                    </Link>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function MarketplacePage({
  searchParams,
}: {
  searchParams: Promise<MarketplaceSearchParams>;
}) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-navy sm:text-3xl">
            Browse Books
          </h1>
          <p className="mt-1 text-sm text-muted">
            Find fiction, non-fiction, textbooks, and exam prep across classes, boards, and
            languages.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/categories"
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-4 py-2 text-xs font-semibold text-navy transition-colors hover:border-primary hover:text-primary sm:text-sm"
          >
            <Compass className="h-4 w-4 text-primary" />
            All Categories
          </Link>
          <Link
            href="/nearby"
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-4 py-2 text-xs font-semibold text-navy transition-colors hover:border-primary hover:text-primary sm:text-sm"
          >
            <MapPin className="h-4 w-4 text-primary" />
            Nearby Map
          </Link>
        </div>
      </div>

      <Suspense
        fallback={
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-72 animate-pulse rounded-2xl border border-border bg-surface" />
            ))}
          </div>
        }
      >
        <MarketplaceContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
