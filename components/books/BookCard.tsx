import Link from 'next/link';
import { MapPin, ShieldCheck } from 'lucide-react';
import { formatDistanceKm, formatINR } from '@/lib/location/privacy';
import {
  CONDITION_LABELS,
  LISTING_TYPE_LABELS,
  type BookListingCard,
  type ListingType,
} from '@/types/domain';

interface BookCardProps {
  listing: BookListingCard;
  isPreview?: boolean;
}

const TYPE_BADGE_STYLES: Record<ListingType, string> = {
  sale: 'bg-navy/90 text-white',
  rent: 'bg-sky-600/95 text-white',
  both: 'bg-navy/90 text-white',
  swap: 'bg-amber-500/95 text-white',
  donate: 'bg-emerald-600/95 text-white',
};

const COVER_ACCENTS = [
  'from-[#0b2447] to-[#1e3a6d]',
  'from-[#ea580c] to-[#f97316]',
  'from-[#0f766e] to-[#14b8a6]',
  'from-[#4338ca] to-[#6366f1]',
];

function getCoverGradient(seed: string): string {
  let sum = 0;
  for (let i = 0; i < seed.length; i++) sum += seed.charCodeAt(i);
  return COVER_ACCENTS[sum % COVER_ACCENTS.length];
}

export function BookCard({ listing, isPreview = false }: BookCardProps) {
  let primaryPrice = formatINR(listing.sale_price);
  if (listing.listing_type === 'rent') {
    primaryPrice = `${formatINR(listing.rental_price)}/${listing.rental_period_days}d`;
  } else if (listing.listing_type === 'swap') {
    primaryPrice = 'Swap';
  } else if (listing.listing_type === 'donate') {
    primaryPrice = 'Free';
  }

  const coverGradient = getCoverGradient(listing.title);

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-border/90 bg-surface shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg">
      <Link
        href={`/books/${listing.id}`}
        className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-gradient-to-br from-red-50/50 via-stone-50 to-rose-50/40 p-5"
      >
        {listing.primary_image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={listing.primary_image_url}
            alt={listing.title}
            className="h-full w-full rounded-xl object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          /* Editorial mini-book mockup when photo is not yet uploaded */
          <div
            className={`relative flex h-full w-[58%] flex-col justify-between rounded-r-lg rounded-l-sm bg-gradient-to-br ${coverGradient} p-3 text-white shadow-md transition-transform duration-300 group-hover:scale-[1.04]`}
          >
            <div className="absolute inset-y-0 left-0 w-1.5 bg-black/20" />
            <div className="pl-1.5">
              <p className="text-[9px] font-semibold uppercase tracking-wider text-white/75 line-clamp-1">
                {listing.category ?? listing.subject ?? 'Book'}
              </p>
              <p className="mt-1 line-clamp-3 text-xs font-bold leading-snug text-white">
                {listing.title}
              </p>
            </div>
            <p className="truncate pl-1.5 text-[10px] text-white/80">
              {listing.author ?? listing.board ?? 'BooksNearbyMe'}
            </p>
          </div>
        )}

        <span
          className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-semibold shadow-xs backdrop-blur-xs ${TYPE_BADGE_STYLES[listing.listing_type]}`}
        >
          {LISTING_TYPE_LABELS[listing.listing_type]}
        </span>

        {isPreview && (
          <span className="absolute right-3 top-3 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-muted shadow-xs backdrop-blur-xs">
            Sample
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="truncate font-semibold text-primary">
            {listing.category ?? listing.subject ?? 'Books'}
          </span>
          <span className="shrink-0 rounded-md bg-stone-100 px-2 py-0.5 font-medium text-navy-soft">
            {CONDITION_LABELS[listing.condition] ?? listing.condition}
          </span>
        </div>

        <h3 className="mt-1.5 line-clamp-2 text-[15px] font-bold leading-snug text-navy transition-colors group-hover:text-primary">
          <Link href={`/books/${listing.id}`}>{listing.title}</Link>
        </h3>

        {listing.author && (
          <p className="mt-0.5 truncate text-xs text-muted">by {listing.author}</p>
        )}

        {listing.class_grade && listing.class_grade !== 'General Reader' && (
          <p className="mt-1.5 inline-flex w-fit rounded-md bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-navy-soft">
            {listing.class_grade}
          </p>
        )}

        <div className="mt-auto pt-3.5">
          <div className="flex items-baseline justify-between gap-2">
            <span
              className={`text-lg font-extrabold tracking-tight ${
                listing.listing_type === 'donate'
                  ? 'text-emerald-700'
                  : listing.listing_type === 'swap'
                    ? 'text-amber-700'
                    : 'text-navy'
              }`}
            >
              {primaryPrice}
            </span>
            {listing.listing_type === 'both' && listing.rental_price !== null && (
              <span className="text-xs font-semibold text-primary">
                Rent {formatINR(listing.rental_price)}
              </span>
            )}
          </div>

          <div className="mt-2.5 flex items-center justify-between border-t border-border/80 pt-2.5 text-xs text-muted">
            <span className="inline-flex items-center gap-1 truncate">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
              <span className="truncate">
                {listing.pickup_area}, {listing.city}
              </span>
            </span>
            <span className="shrink-0 font-semibold text-navy-soft">
              {formatDistanceKm(listing.distance_km)}
            </span>
          </div>

          {!isPreview && (
            <div className="mt-1.5 flex items-center justify-between text-[11px] text-muted">
              <span className="inline-flex items-center gap-1 truncate">
                <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                {listing.owner_name}
              </span>
              {listing.owner_rating > 0 && <span>★ {listing.owner_rating.toFixed(1)}</span>}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
