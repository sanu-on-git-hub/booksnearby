import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { Bell, BookPlus, Heart, Package, Settings } from 'lucide-react';
import {
  TransactionDashboardSection,
  type OrderItem,
  type RentalItem,
} from '@/components/books/TransactionDashboardSection';
import { formatINR } from '@/lib/location/privacy';
import { createClient } from '@/lib/supabase/server';

export const metadata: Metadata = {
  title: 'Dashboard',
};

async function DashboardContent() {
  const supabase = await createClient();

  if (!supabase) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-8 text-center">
        <h2 className="text-lg font-bold text-navy">Supabase Not Connected Yet</h2>
        <p className="mt-2 text-sm text-muted">
          Add your Supabase credentials in <code className="rounded bg-slate-100 px-1">.env.local</code>{' '}
          to view your published books, rentals, orders, and saved favorites.
        </p>
        <Link
          href="/sell"
          className="mt-5 inline-flex rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          Try Listing Form Preview
        </Link>
      </div>
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-8 text-center">
        <h2 className="text-xl font-bold text-navy">Sign in to view your dashboard</h2>
        <p className="mt-2 text-sm text-muted">
          Manage your book listings, rentals, orders, and saved favorites in one place.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            href="/login"
            className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
          >
            Log in
          </Link>
          <Link
            href="/signup"
            className="rounded-xl border border-border px-5 py-2.5 text-sm font-semibold text-navy hover:bg-background"
          >
            Sign up
          </Link>
        </div>
      </div>
    );
  }

  const [
    { data: myListings },
    { data: myFavorites },
    { data: orderRows },
    { data: rentalRows },
    { data: notifications },
    { data: profile },
  ] = await Promise.all([
    supabase
      .from('listings')
      .select('id, title, listing_type, sale_price, rental_price, status, pickup_area, city, created_at')
      .eq('owner_id', user.id)
      .order('created_at', { ascending: false }),
    supabase
      .from('favorites')
      .select(
        'listing_id, listing:listings(id, title, listing_type, sale_price, rental_price, pickup_area, city, status)',
      )
      .eq('user_id', user.id),
    supabase
      .from('orders')
      .select(
        `
        id, listing_id, buyer_id, seller_id, agreed_price, status,
        listing:listings(title),
        buyer:profiles!orders_buyer_id_fkey(display_name),
        seller:profiles!orders_seller_id_fkey(display_name)
      `,
      )
      .or(`buyer_id.eq.${user.id},seller_id.eq.${user.id}`)
      .order('created_at', { ascending: false }),
    supabase
      .from('rentals')
      .select(
        `
        id, listing_id, renter_id, owner_id, start_date, due_date, rental_fee, deposit_amount, status, damage_notes,
        listing:listings(title),
        renter:profiles!rentals_renter_id_fkey(display_name),
        owner:profiles!rentals_owner_id_fkey(display_name)
      `,
      )
      .or(`renter_id.eq.${user.id},owner_id.eq.${user.id}`)
      .order('created_at', { ascending: false }),
    supabase
      .from('notifications')
      .select('id, title, body, link, is_read, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(5),
    supabase.from('profiles').select('role').eq('id', user.id).maybeSingle(),
  ]);

  const orders: OrderItem[] = (orderRows ?? []).map((row) => {
    const listing = Array.isArray(row.listing) ? row.listing[0] : row.listing;
    const buyer = Array.isArray(row.buyer) ? row.buyer[0] : row.buyer;
    const seller = Array.isArray(row.seller) ? row.seller[0] : row.seller;
    const isBuyer = row.buyer_id === user.id;
    return {
      id: row.id,
      listing_id: row.listing_id,
      listing_title: listing?.title ?? 'Book',
      buyer_id: row.buyer_id,
      seller_id: row.seller_id,
      other_name: isBuyer ? seller?.display_name ?? 'Seller' : buyer?.display_name ?? 'Buyer',
      agreed_price: row.agreed_price,
      status: row.status,
    };
  });

  const rentals: RentalItem[] = (rentalRows ?? []).map((row) => {
    const listing = Array.isArray(row.listing) ? row.listing[0] : row.listing;
    const renter = Array.isArray(row.renter) ? row.renter[0] : row.renter;
    const owner = Array.isArray(row.owner) ? row.owner[0] : row.owner;
    const isOwner = row.owner_id === user.id;
    return {
      id: row.id,
      listing_id: row.listing_id,
      listing_title: listing?.title ?? 'Book',
      renter_id: row.renter_id,
      owner_id: row.owner_id,
      other_name: isOwner ? renter?.display_name ?? 'Renter' : owner?.display_name ?? 'Owner',
      start_date: row.start_date,
      due_date: row.due_date,
      rental_fee: row.rental_fee,
      deposit_amount: row.deposit_amount,
      status: row.status,
      damage_notes: row.damage_notes,
    };
  });

  return (
    <div className="space-y-10">
      {/* Quick Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-4">
        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/profile"
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-3.5 py-2 text-xs font-semibold text-navy hover:border-primary"
          >
            <Settings className="h-3.5 w-3.5 text-primary" />
            Profile &amp; Account Settings
          </Link>
          <Link
            href={`/u/${user.id}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-3.5 py-2 text-xs font-semibold text-navy hover:border-primary"
          >
            Public Seller Profile
          </Link>
          {profile?.role === 'admin' && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-xl bg-navy px-3.5 py-2 text-xs font-semibold text-white"
            >
              Admin Moderation Panel
            </Link>
          )}
        </div>
        <Link
          href="/sell"
          className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-primary-hover"
        >
          <BookPlus className="h-4 w-4" />
          New Listing
        </Link>
      </div>

      {/* Recent Notifications */}
      {notifications && notifications.length > 0 && (
        <section>
          <h2 className="inline-flex items-center gap-2 text-lg font-bold text-navy">
            <Bell className="h-4 w-4 text-primary" />
            Recent Alerts
          </h2>
          <div className="mt-3 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
            {notifications.map((n) => (
              <Link
                key={n.id}
                href={n.link || '/messages'}
                className="flex items-center justify-between gap-4 px-4 py-3 text-xs hover:bg-background"
              >
                <div>
                  <p className="font-semibold text-navy">{n.title}</p>
                  {n.body && <p className="text-muted">{n.body}</p>}
                </div>
                <span className="shrink-0 text-[11px] text-muted">
                  {new Date(n.created_at).toLocaleDateString()}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Orders & Rentals */}
      <TransactionDashboardSection
        currentUserId={user.id}
        orders={orders}
        rentals={rentals}
      />

      {/* My Listings */}
      <section>
        <h2 className="inline-flex items-center gap-2 text-xl font-bold text-navy">
          <Package className="h-5 w-5 text-primary" />
          My Book Listings ({myListings?.length ?? 0})
        </h2>

        {!myListings || myListings.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-border bg-surface p-8 text-center text-sm text-muted">
            You haven&apos;t listed any books yet.
          </div>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {myListings.map((item) => (
              <Link
                key={item.id}
                href={`/books/${item.id}`}
                className="rounded-2xl border border-border bg-surface p-5 transition-colors hover:border-primary"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-navy">
                    {item.status.replace('_', ' ')}
                  </span>
                  <span className="text-sm font-bold text-primary">
                    {item.sale_price !== null
                      ? formatINR(item.sale_price)
                      : `${formatINR(item.rental_price)}/rent`}
                  </span>
                </div>
                <h3 className="mt-3 line-clamp-1 font-semibold text-navy">{item.title}</h3>
                <p className="mt-1 text-xs text-muted">
                  {item.pickup_area}, {item.city}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Favorites */}
      <section>
        <h2 className="inline-flex items-center gap-2 text-xl font-bold text-navy">
          <Heart className="h-5 w-5 text-red-500" />
          Saved Favorites ({myFavorites?.length ?? 0})
        </h2>

        {!myFavorites || myFavorites.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-border bg-surface p-8 text-center text-sm text-muted">
            Books you save while browsing will appear here.
          </div>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {myFavorites.map((fav) => {
              const l = Array.isArray(fav.listing) ? fav.listing[0] : fav.listing;
              if (!l) return null;
              return (
                <Link
                  key={fav.listing_id}
                  href={`/books/${l.id}`}
                  className="rounded-2xl border border-border bg-surface p-5 transition-colors hover:border-primary"
                >
                  <h3 className="line-clamp-1 font-semibold text-navy">{l.title}</h3>
                  <p className="mt-1 text-xs text-muted">
                    {l.pickup_area}, {l.city}
                  </p>
                  <p className="mt-2 text-sm font-bold text-primary">
                    {l.sale_price !== null
                      ? formatINR(l.sale_price)
                      : `${formatINR(l.rental_price)}/rent`}
                  </p>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-navy sm:text-3xl">My Dashboard</h1>
        <p className="mt-1 text-sm text-muted">
          Track your listed textbooks, orders, active rentals, and saved books.
        </p>
      </div>

      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-surface" />}>
        <DashboardContent />
      </Suspense>
    </div>
  );
}
