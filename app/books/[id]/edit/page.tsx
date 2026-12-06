import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { Suspense } from 'react';
import { ArrowLeft } from 'lucide-react';
import { ListingForm } from '@/components/forms/ListingForm';
import { getSupabaseConfig } from '@/lib/supabase/config';
import { createClient } from '@/lib/supabase/server';
import type { ListingCondition, ListingType, PickupDeliveryOption } from '@/types/domain';

export const metadata: Metadata = {
  title: 'Edit Listing',
};

async function EditListingLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { isConfigured } = getSupabaseConfig();
  const supabase = await createClient();
  if (!supabase) redirect('/marketplace');

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: listing } = await supabase
    .from('listings')
    .select(
      'id, owner_id, title, author, isbn, publisher, edition, category, language, class_grade, board, subject, condition, listing_type, sale_price, rental_price, rental_period_days, deposit_amount, swap_preferences, pickup_delivery, available_qty, description, city, pickup_area',
    )
    .eq('id', id)
    .single();

  if (!listing || listing.owner_id !== user.id) {
    notFound();
  }

  return (
    <ListingForm
      isConfigured={isConfigured}
      userId={user.id}
      mode="edit"
      initialData={{
        id: listing.id,
        title: listing.title,
        author: listing.author ?? '',
        isbn: listing.isbn ?? '',
        publisher: listing.publisher ?? '',
        edition: listing.edition ?? '',
        category: listing.category ?? listing.subject ?? 'Fiction & Novels',
        language: listing.language ?? 'English',
        class_grade: listing.class_grade ?? 'General Reader',
        board: listing.board ?? 'Paperback',
        subject: listing.subject ?? 'General / Fiction',
        condition: listing.condition as ListingCondition,
        listing_type: listing.listing_type as ListingType,
        sale_price: listing.sale_price,
        rental_price: listing.rental_price,
        rental_period_days: listing.rental_period_days,
        deposit_amount: listing.deposit_amount,
        swap_preferences: listing.swap_preferences ?? '',
        pickup_delivery: (listing.pickup_delivery ?? 'pickup') as PickupDeliveryOption,
        available_qty: listing.available_qty,
        description: listing.description ?? '',
        city: listing.city,
        pickup_area: listing.pickup_area,
      }}
    />
  );
}

export default function EditListingPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <Link
        href="/dashboard"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-navy"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Dashboard
      </Link>
      <h1 className="mb-6 text-2xl font-bold text-navy sm:text-3xl">Edit Book Listing</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-surface" />}>
        <EditListingLoader params={params} />
      </Suspense>
    </div>
  );
}
