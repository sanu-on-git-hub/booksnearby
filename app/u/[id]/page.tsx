import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { MapPin, ShieldCheck, Star } from 'lucide-react';
import { BookCard } from '@/components/books/BookCard';
import { createClient } from '@/lib/supabase/server';
import type { BookListingCard } from '@/types/domain';

export const metadata: Metadata = {
  title: 'Seller Profile',
};

async function PublicSellerContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  if (!supabase) notFound();

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, display_name, bio, city, neighborhood, rating_avg, rating_count, show_phone, phone, created_at')
    .eq('id', id)
    .single();

  if (!profile) notFound();

  const [{ data: listings }, { data: reviews }] = await Promise.all([
    supabase
      .from('listings')
      .select(
        `
        id, owner_id, title, author, isbn, edition, class_grade, board, subject,
        condition, listing_type, sale_price, rental_price, rental_period_days, deposit_amount,
        pickup_area, city, created_at,
        images:listing_images(public_url, sort_order)
      `,
      )
      .eq('owner_id', profile.id)
      .eq('status', 'active')
      .order('created_at', { ascending: false }),
    supabase
      .from('reviews')
      .select(
        'id, rating, comment, created_at, reviewer:profiles!reviews_reviewer_id_fkey(display_name)',
      )
      .eq('reviewee_id', profile.id)
      .order('created_at', { ascending: false })
      .limit(10),
  ]);

  const cards: BookListingCard[] = (listings ?? []).map((l) => {
    const imgs = [...(l.images ?? [])].sort((a, b) => a.sort_order - b.sort_order);
    return {
      ...l,
      owner_name: profile.display_name,
      owner_rating: Number(profile.rating_avg),
      distance_km: null,
      primary_image_url: imgs[0]?.public_url ?? null,
    } as BookListingCard;
  });

  return (
    <div className="space-y-10">
      <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
              <ShieldCheck className="h-4 w-4" />
              BooksNearbyMe Reader
            </span>
            <h1 className="mt-1 text-2xl font-bold text-navy">{profile.display_name}</h1>
            {(profile.neighborhood || profile.city) && (
              <p className="mt-1 inline-flex items-center gap-1 text-sm text-muted">
                <MapPin className="h-4 w-4 text-primary" />
                {[profile.neighborhood, profile.city].filter(Boolean).join(', ')}
              </p>
            )}
            {profile.bio && <p className="mt-3 max-w-2xl text-sm text-navy-soft">{profile.bio}</p>}
            {profile.show_phone && profile.phone && (
              <p className="mt-2 text-xs font-medium text-navy">Phone: {profile.phone}</p>
            )}
          </div>

          <div className="rounded-2xl border border-border bg-background px-5 py-4 text-center">
            <div className="inline-flex items-center gap-1 text-xl font-bold text-navy">
              <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
              {Number(profile.rating_count) > 0 ? Number(profile.rating_avg).toFixed(1) : 'New'}
            </div>
            <p className="mt-0.5 text-xs text-muted">{profile.rating_count} reviews</p>
          </div>
        </div>
      </div>

      <section>
        <h2 className="text-xl font-bold text-navy">Active Listings ({cards.length})</h2>
        {cards.length === 0 ? (
          <p className="mt-3 text-sm text-muted">No active listings right now.</p>
        ) : (
          <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {cards.map((c) => (
              <BookCard key={c.id} listing={c} />
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="text-xl font-bold text-navy">Reviews ({reviews?.length ?? 0})</h2>
        {!reviews || reviews.length === 0 ? (
          <p className="mt-3 text-sm text-muted">No reviews yet.</p>
        ) : (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {reviews.map((r) => {
              const reviewer = Array.isArray(r.reviewer) ? r.reviewer[0] : r.reviewer;
              return (
                <div key={r.id} className="rounded-2xl border border-border bg-surface p-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-navy">
                      {reviewer?.display_name ?? 'Student'}
                    </span>
                    <span className="font-bold text-amber-600">★ {r.rating}/5</span>
                  </div>
                  {r.comment && <p className="mt-2 text-sm text-navy-soft">{r.comment}</p>}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export default function PublicSellerPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-surface" />}>
        <PublicSellerContent params={params} />
      </Suspense>
    </div>
  );
}
