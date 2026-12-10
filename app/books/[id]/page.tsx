import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { ArrowLeft, MapPin, ShieldAlert, ShieldCheck } from 'lucide-react';
import { ListingActions } from '@/components/books/ListingActions';
import { ListingGallery } from '@/components/books/ListingGallery';
import { SAMPLE_LISTINGS } from '@/lib/data/sample-listings';
import { formatINR } from '@/lib/location/privacy';
import { createClient } from '@/lib/supabase/server';
import {
  CONDITION_LABELS,
  LISTING_TYPE_LABELS,
  PICKUP_DELIVERY_LABELS,
  type ListingCondition,
  type ListingStatus,
  type ListingType,
  type PickupDeliveryOption,
} from '@/types/domain';

export const metadata: Metadata = {
  title: 'Book Details',
};

function PriceSummary({
  listingType,
  salePrice,
  rentalPrice,
  rentalPeriodDays,
  depositAmount,
  swapPreferences,
}: {
  listingType: ListingType;
  salePrice: number | null;
  rentalPrice: number | null;
  rentalPeriodDays: number;
  depositAmount: number;
  swapPreferences?: string | null;
}) {
  return (
    <div className="flex flex-wrap gap-6">
      {(listingType === 'sale' || listingType === 'both') && salePrice !== null && (
        <div>
          <p className="text-xs font-medium text-muted">Buy Price</p>
          <p className="text-2xl font-bold text-navy">{formatINR(salePrice)}</p>
        </div>
      )}
      {(listingType === 'rent' || listingType === 'both') && rentalPrice !== null && (
        <div>
          <p className="text-xs font-medium text-muted">Rent ({rentalPeriodDays} days)</p>
          <p className="text-2xl font-bold text-primary">{formatINR(rentalPrice)}</p>
          {depositAmount > 0 && (
            <p className="text-xs text-muted">Deposit: {formatINR(depositAmount)}</p>
          )}
        </div>
      )}
      {listingType === 'swap' && (
        <div>
          <p className="text-xs font-medium text-muted">Exchange / Swap</p>
          <p className="text-xl font-bold text-primary">Open to Book Swap</p>
          {swapPreferences && <p className="mt-1 text-xs text-navy-soft">{swapPreferences}</p>}
        </div>
      )}
      {listingType === 'donate' && (
        <div>
          <p className="text-xs font-medium text-muted">Community Donation</p>
          <p className="text-2xl font-bold text-primary">Free</p>
          <p className="text-xs text-muted">Available to a reader who will enjoy or use it.</p>
        </div>
      )}
    </div>
  );
}

async function BookDetailContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const sample = SAMPLE_LISTINGS.find((s) => s.id === id);
  if (sample) {
    return (
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <ListingGallery
            title={sample.title}
            images={[]}
            subtitle={sample.category ?? sample.board}
          />
        </div>

        <div className="space-y-6 lg:col-span-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-navy px-3 py-1 text-xs font-semibold text-white">
                {LISTING_TYPE_LABELS[sample.listing_type]}
              </span>
              <span className="rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary">
                {CONDITION_LABELS[sample.condition]}
              </span>
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                Sample Listing
              </span>
            </div>
            <h1 className="mt-3 text-2xl font-bold text-navy sm:text-3xl">{sample.title}</h1>
            {sample.author && <p className="mt-1 text-sm text-muted">by {sample.author}</p>}
          </div>

          <div className="rounded-2xl border border-border bg-surface p-5">
            <PriceSummary
              listingType={sample.listing_type}
              salePrice={sample.sale_price}
              rentalPrice={sample.rental_price}
              rentalPeriodDays={sample.rental_period_days}
              depositAmount={sample.deposit_amount}
              swapPreferences={sample.swap_preferences}
            />
          </div>

          <dl className="grid grid-cols-2 gap-3 rounded-2xl border border-border bg-surface p-5 text-sm">
            <div>
              <dt className="text-xs text-muted">Category</dt>
              <dd className="font-medium text-navy">{sample.category ?? sample.subject ?? '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Language</dt>
              <dd className="font-medium text-navy">{sample.language ?? 'English'}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Handoff</dt>
              <dd className="font-medium text-navy">
                {PICKUP_DELIVERY_LABELS[sample.pickup_delivery ?? 'pickup']}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">ISBN</dt>
              <dd className="font-mono text-xs font-medium text-navy">{sample.isbn ?? '—'}</dd>
            </div>
          </dl>

          <div className="flex items-center justify-between rounded-2xl border border-border bg-surface p-4 text-sm">
            <div className="flex items-center gap-2.5">
              <MapPin className="h-5 w-5 text-primary" />
              <div>
                <p className="font-semibold text-navy">
                  {sample.pickup_area}, {sample.city}
                </p>
                <p className="text-xs text-muted">Approximate pickup area (privacy protected)</p>
              </div>
            </div>
            <div className="text-right">
              <p className="inline-flex items-center gap-1 font-semibold text-navy">
                <ShieldCheck className="h-4 w-4 text-primary" />
                {sample.owner_name}
              </p>
            </div>
          </div>

          <ListingActions
            listingId={sample.id}
            listingType={sample.listing_type}
            rentalPeriodDays={sample.rental_period_days}
            isOwner={false}
            isAuthenticated={false}
            isPreview
            initialFavorited={false}
            initialStatus="active"
          />
        </div>
      </div>
    );
  }

  const supabase = await createClient();
  if (!supabase) {
    notFound();
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: listing, error } = await supabase
    .from('listings')
    .select(
      `
      id, owner_id, title, author, isbn, publisher, edition, category, language,
      class_grade, board, subject, condition, listing_type, sale_price, rental_price,
      rental_period_days, deposit_amount, swap_preferences, pickup_delivery,
      available_qty, description, pickup_area, city, status, created_at,
      owner:profiles!listings_owner_id_fkey(id, display_name, rating_avg, rating_count, city),
      images:listing_images(id, public_url, sort_order)
    `,
    )
    .eq('id', id)
    .single();

  if (error || !listing) {
    notFound();
  }

  const owner = Array.isArray(listing.owner) ? listing.owner[0] : listing.owner;
  const images = [...(listing.images ?? [])].sort((a, b) => a.sort_order - b.sort_order);
  const isOwner = user?.id === listing.owner_id;

  if (!isOwner && listing.status === 'active') {
    void supabase.rpc('increment_listing_view', { p_listing_id: listing.id });
  }

  let isFavorited = false;
  if (user && !isOwner) {
    const { data: fav } = await supabase
      .from('favorites')
      .select('listing_id')
      .eq('user_id', user.id)
      .eq('listing_id', listing.id)
      .maybeSingle();
    isFavorited = Boolean(fav);
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="lg:col-span-6">
        <ListingGallery
          title={listing.title}
          images={images}
          subtitle={listing.category ?? listing.board}
        />
      </div>

      <div className="space-y-6 lg:col-span-6">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-navy px-3 py-1 text-xs font-semibold text-white">
              {LISTING_TYPE_LABELS[listing.listing_type as ListingType]}
            </span>
            <span className="rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary">
              {CONDITION_LABELS[listing.condition as ListingCondition] ?? listing.condition}
            </span>
            {listing.status !== 'active' && (
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold capitalize text-amber-900">
                {listing.status.replace('_', ' ')}
              </span>
            )}
          </div>
          <h1 className="mt-3 text-2xl font-bold text-navy sm:text-3xl">{listing.title}</h1>
          {listing.author && <p className="mt-1 text-sm text-muted">by {listing.author}</p>}
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5">
          <PriceSummary
            listingType={listing.listing_type as ListingType}
            salePrice={listing.sale_price}
            rentalPrice={listing.rental_price}
            rentalPeriodDays={listing.rental_period_days}
            depositAmount={listing.deposit_amount}
            swapPreferences={listing.swap_preferences}
          />

          <p className="mt-3 flex items-start gap-1.5 text-xs text-muted">
            <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
            Meet in a daylight public place and inspect the book before paying or swapping.
            BooksNearbyMe does not hold funds or guarantee transactions.
          </p>
        </div>

        {listing.description && (
          <div className="rounded-2xl border border-border bg-surface p-5">
            <h2 className="text-sm font-bold text-navy">About this copy</h2>
            <p className="mt-2 whitespace-pre-line text-sm text-navy-soft">{listing.description}</p>
          </div>
        )}

        <dl className="grid grid-cols-2 gap-3 rounded-2xl border border-border bg-surface p-5 text-sm">
          <div>
            <dt className="text-xs text-muted">Category</dt>
            <dd className="font-medium text-navy">
              {listing.category ?? listing.subject ?? '—'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Language</dt>
            <dd className="font-medium text-navy">{listing.language ?? 'English'}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Audience / Format</dt>
            <dd className="font-medium text-navy">
              {[listing.class_grade, listing.board].filter(Boolean).join(' · ') || '—'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Handoff Preference</dt>
            <dd className="font-medium text-navy">
              {PICKUP_DELIVERY_LABELS[(listing.pickup_delivery ?? 'pickup') as PickupDeliveryOption]}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Edition / Publisher</dt>
            <dd className="font-medium text-navy">
              {[listing.edition, listing.publisher].filter(Boolean).join(' · ') || '—'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted">ISBN · Copies</dt>
            <dd className="font-mono text-xs font-medium text-navy">
              {listing.isbn ?? '—'} · {listing.available_qty}
            </dd>
          </div>
        </dl>

        <div className="flex items-center justify-between rounded-2xl border border-border bg-surface p-4 text-sm">
          <div className="flex items-center gap-2.5">
            <MapPin className="h-5 w-5 text-primary" />
            <div>
              <p className="font-semibold text-navy">
                {listing.pickup_area}, {listing.city}
              </p>
              <p className="text-xs text-muted">Approximate pickup area</p>
            </div>
          </div>
          <div className="text-right">
            <Link
              href={`/u/${listing.owner_id}`}
              className="inline-flex items-center gap-1 font-semibold text-navy hover:text-primary"
            >
              <ShieldCheck className="h-4 w-4 text-primary" />
              {owner?.display_name ?? 'Reader'}
            </Link>
            <p className="text-xs text-muted">
              {owner && Number(owner.rating_count) > 0
                ? `★ ${Number(owner.rating_avg).toFixed(1)} (${owner.rating_count})`
                : 'New member'}
            </p>
          </div>
        </div>

        <ListingActions
          listingId={listing.id}
          listingType={listing.listing_type as ListingType}
          rentalPeriodDays={listing.rental_period_days}
          isOwner={isOwner}
          isAuthenticated={Boolean(user)}
          isPreview={false}
          initialFavorited={isFavorited}
          initialStatus={listing.status as ListingStatus}
        />
      </div>
    </div>
  );
}

export default function BookDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <Link
        href="/marketplace"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-navy"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to browse
      </Link>

      <Suspense
        fallback={
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="h-96 animate-pulse rounded-2xl bg-surface lg:col-span-6" />
            <div className="h-96 animate-pulse rounded-2xl bg-surface lg:col-span-6" />
          </div>
        }
      >
        <BookDetailContent params={params} />
      </Suspense>
    </div>
  );
}
