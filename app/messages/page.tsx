import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { MessageSquare } from 'lucide-react';
import { startOrGetConversationAction } from '@/app/messages/actions';
import { formatINR } from '@/lib/location/privacy';
import { createClient } from '@/lib/supabase/server';

export const metadata: Metadata = {
  title: 'Messages',
};

async function MessagesInbox({
  searchParams,
}: {
  searchParams: Promise<{ listing?: string }>;
}) {
  const { listing: listingId } = await searchParams;
  const supabase = await createClient();

  if (!supabase) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-8 text-center">
        <MessageSquare className="mx-auto h-10 w-10 text-primary/70" />
        <h2 className="mt-3 text-lg font-bold text-navy">Supabase Not Connected Yet</h2>
        <p className="mt-1.5 text-sm text-muted">
          Realtime buyer-seller chat activates once you add your Supabase project keys in{' '}
          <code className="rounded bg-slate-100 px-1">.env.local</code>.
        </p>
      </div>
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-8 text-center">
        <h2 className="text-xl font-bold text-navy">Sign in to view your messages</h2>
        <p className="mt-2 text-sm text-muted">
          Chat directly with local buyers and sellers inside BooksNearbyMe.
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

  // If navigated via "Contact Seller" on a listing, open or create that conversation immediately
  if (listingId) {
    const res = await startOrGetConversationAction(listingId);
    if (res.ok && res.conversationId) {
      redirect(`/messages/${res.conversationId}`);
    }
  }

  const { data: conversations } = await supabase
    .from('conversations')
    .select(
      `
      id, listing_id, buyer_id, seller_id, last_message_at, is_blocked,
      listing:listings(id, title, sale_price, rental_price, status),
      buyer:profiles!conversations_buyer_id_fkey(id, display_name),
      seller:profiles!conversations_seller_id_fkey(id, display_name)
    `,
    )
    .or(`buyer_id.eq.${user.id},seller_id.eq.${user.id}`)
    .order('last_message_at', { ascending: false });

  if (!conversations || conversations.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-surface p-12 text-center">
        <MessageSquare className="mx-auto h-10 w-10 text-muted" />
        <h2 className="mt-3 text-base font-bold text-navy">No conversations yet</h2>
        <p className="mt-1 text-sm text-muted">
          Open any book listing and click &ldquo;Contact Seller&rdquo; to start chatting.
        </p>
        <Link
          href="/marketplace"
          className="mt-5 inline-flex rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          Browse Books
        </Link>
      </div>
    );
  }

  return (
    <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
      {conversations.map((conv) => {
        const listing = Array.isArray(conv.listing) ? conv.listing[0] : conv.listing;
        const buyer = Array.isArray(conv.buyer) ? conv.buyer[0] : conv.buyer;
        const seller = Array.isArray(conv.seller) ? conv.seller[0] : conv.seller;
        const isBuyer = conv.buyer_id === user.id;
        const otherName = isBuyer
          ? seller?.display_name ?? 'Seller'
          : buyer?.display_name ?? 'Buyer';

        return (
          <Link
            key={conv.id}
            href={`/messages/${conv.id}`}
            className="flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-background"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="truncate text-sm font-bold text-navy">{otherName}</p>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-muted">
                  {isBuyer ? 'Buying' : 'Selling'}
                </span>
                {conv.is_blocked && (
                  <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-600">
                    Blocked
                  </span>
                )}
              </div>
              <p className="mt-0.5 truncate text-xs text-navy-soft">
                {listing?.title ?? 'Book Listing'}
              </p>
            </div>

            <div className="shrink-0 text-right">
              {listing && (
                <p className="text-xs font-bold text-primary">
                  {listing.sale_price !== null
                    ? formatINR(listing.sale_price)
                    : `${formatINR(listing.rental_price)}/rent`}
                </p>
              )}
              <p className="mt-0.5 text-[11px] text-muted">
                {new Date(conv.last_message_at).toLocaleDateString()}
              </p>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

export default function MessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ listing?: string }>;
}) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-navy sm:text-3xl">Messages</h1>
        <p className="mt-1 text-sm text-muted">
          Coordinate book condition checks and safe public meetups.
        </p>
      </div>

      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-surface" />}>
        <MessagesInbox searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
