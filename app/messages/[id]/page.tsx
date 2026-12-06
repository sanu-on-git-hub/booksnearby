import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { Suspense } from 'react';
import { ArrowLeft, BookOpen, MapPin } from 'lucide-react';
import { ChatWindow, type ChatMessage } from '@/components/chat/ChatWindow';
import { getSupabaseConfig } from '@/lib/supabase/config';
import { formatINR } from '@/lib/location/privacy';
import { createClient } from '@/lib/supabase/server';

export const metadata: Metadata = {
  title: 'Conversation',
};

async function ThreadContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { isConfigured } = getSupabaseConfig();
  const supabase = await createClient();

  if (!supabase) {
    redirect('/messages');
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect('/login');
  }

  const { data: conv, error } = await supabase
    .from('conversations')
    .select(
      `
      id, listing_id, buyer_id, seller_id, is_blocked, blocked_by,
      listing:listings(id, title, sale_price, rental_price, pickup_area, city, status),
      buyer:profiles!conversations_buyer_id_fkey(id, display_name),
      seller:profiles!conversations_seller_id_fkey(id, display_name)
    `,
    )
    .eq('id', id)
    .single();

  if (error || !conv || (conv.buyer_id !== user.id && conv.seller_id !== user.id)) {
    notFound();
  }

  // Mark incoming messages as read
  await supabase
    .from('messages')
    .update({ read_at: new Date().toISOString() })
    .eq('conversation_id', conv.id)
    .neq('sender_id', user.id)
    .is('read_at', null);

  const { data: messageRows } = await supabase
    .from('messages')
    .select('id, conversation_id, sender_id, body, read_at, created_at')
    .eq('conversation_id', conv.id)
    .order('created_at', { ascending: true });

  const listing = Array.isArray(conv.listing) ? conv.listing[0] : conv.listing;
  const buyer = Array.isArray(conv.buyer) ? conv.buyer[0] : conv.buyer;
  const seller = Array.isArray(conv.seller) ? conv.seller[0] : conv.seller;
  const isBuyer = conv.buyer_id === user.id;
  const otherUserId = isBuyer ? conv.seller_id : conv.buyer_id;
  const otherUserName = isBuyer
    ? seller?.display_name ?? 'Seller'
    : buyer?.display_name ?? 'Buyer';

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="lg:col-span-8">
        <ChatWindow
          conversationId={conv.id}
          currentUserId={user.id}
          otherUserId={otherUserId}
          otherUserName={otherUserName}
          initialMessages={(messageRows ?? []) as ChatMessage[]}
          initialBlocked={conv.is_blocked}
          blockedByMe={conv.blocked_by === user.id}
          isConfigured={isConfigured}
        />
      </div>

      <aside className="space-y-4 lg:col-span-4">
        {listing && (
          <div className="rounded-2xl border border-border bg-surface p-5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
              <BookOpen className="h-3.5 w-3.5" />
              Book Discussed
            </div>
            <h2 className="mt-2 text-base font-bold text-navy">{listing.title}</h2>
            <p className="mt-1 text-sm font-bold text-primary">
              {listing.sale_price !== null
                ? `Buy: ${formatINR(listing.sale_price)}`
                : `Rent: ${formatINR(listing.rental_price)}`}
            </p>
            <p className="mt-2 inline-flex items-center gap-1 text-xs text-muted">
              <MapPin className="h-3.5 w-3.5 text-primary" />
              {listing.pickup_area}, {listing.city}
            </p>
            <Link
              href={`/books/${listing.id}`}
              className="mt-4 block rounded-xl border border-border bg-background py-2 text-center text-xs font-semibold text-navy hover:border-primary"
            >
              View Book Details
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}

export default function ConversationPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <Link
        href="/messages"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-navy"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Inbox
      </Link>

      <Suspense fallback={<div className="h-[560px] animate-pulse rounded-2xl bg-surface" />}>
        <ThreadContent params={params} />
      </Suspense>
    </div>
  );
}
