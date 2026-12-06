'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

export async function createOrderRequestAction(listingId: string) {
  const supabase = await createClient();
  if (!supabase) return { ok: false, error: 'Supabase is not configured.' };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Please log in to reserve this book.' };

  const { data: listing } = await supabase
    .from('listings')
    .select('id, owner_id, sale_price, listing_type, status')
    .eq('id', listingId)
    .single();

  if (!listing || listing.status !== 'active') {
    return { ok: false, error: 'This listing is not currently available.' };
  }
  if (listing.owner_id === user.id) {
    return { ok: false, error: 'You cannot buy your own listing.' };
  }
  if (listing.listing_type === 'rent' || listing.sale_price === null) {
    return { ok: false, error: 'This listing is only available for rent.' };
  }

  const { data: order, error } = await supabase
    .from('orders')
    .insert({
      listing_id: listing.id,
      buyer_id: user.id,
      seller_id: listing.owner_id,
      agreed_price: listing.sale_price,
      status: 'reserved',
    })
    .select('id')
    .single();

  if (error || !order) {
    return { ok: false, error: error?.message ?? 'Could not create order request.' };
  }

  revalidatePath(`/books/${listingId}`);
  revalidatePath('/dashboard');
  return { ok: true, orderId: order.id };
}

export async function confirmOrderAction(
  orderId: string,
  action: 'confirm' | 'cancel',
) {
  const supabase = await createClient();
  if (!supabase) return { ok: false, error: 'Supabase is not configured.' };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Please log in.' };

  const { data: order } = await supabase
    .from('orders')
    .select('id, listing_id, buyer_id, seller_id, status, buyer_confirmed_at, seller_confirmed_at')
    .eq('id', orderId)
    .single();

  if (!order || (order.buyer_id !== user.id && order.seller_id !== user.id)) {
    return { ok: false, error: 'Order not found.' };
  }

  if (action === 'cancel') {
    const { error } = await supabase
      .from('orders')
      .update({ status: 'cancelled' })
      .eq('id', order.id);
    if (error) return { ok: false, error: error.message };
    revalidatePath('/dashboard');
    revalidatePath(`/books/${order.listing_id}`);
    return { ok: true };
  }

  const isBuyer = order.buyer_id === user.id;
  const now = new Date().toISOString();
  const buyerDone = isBuyer ? now : order.buyer_confirmed_at;
  const sellerDone = !isBuyer ? now : order.seller_confirmed_at;

  const nextStatus =
    buyerDone && sellerDone
      ? 'completed'
      : isBuyer
        ? 'buyer_confirmed'
        : 'seller_confirmed';

  const { error } = await supabase
    .from('orders')
    .update({
      buyer_confirmed_at: buyerDone,
      seller_confirmed_at: sellerDone,
      status: nextStatus,
    })
    .eq('id', order.id);

  if (error) return { ok: false, error: error.message };

  if (nextStatus === 'completed' && !isBuyer) {
    await supabase
      .from('listings')
      .update({ status: 'sold' })
      .eq('id', order.listing_id)
      .eq('owner_id', user.id);
  }

  revalidatePath('/dashboard');
  revalidatePath(`/books/${order.listing_id}`);
  return { ok: true, status: nextStatus };
}

export async function createRentalRequestAction(
  listingId: string,
  startDate: string,
  durationDays: number,
) {
  const supabase = await createClient();
  if (!supabase) return { ok: false, error: 'Supabase is not configured.' };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Please log in to request a rental.' };

  const { data: listing } = await supabase
    .from('listings')
    .select('id, owner_id, rental_price, deposit_amount, listing_type, status')
    .eq('id', listingId)
    .single();

  if (!listing || listing.status !== 'active') {
    return { ok: false, error: 'This listing is not currently available.' };
  }
  if (listing.owner_id === user.id) {
    return { ok: false, error: 'You cannot rent your own listing.' };
  }
  if (listing.listing_type === 'sale' || listing.rental_price === null) {
    return { ok: false, error: 'This listing is for sale only.' };
  }

  const start = new Date(startDate);
  if (Number.isNaN(start.getTime())) {
    return { ok: false, error: 'Choose a valid start date.' };
  }
  const safeDays = Math.min(365, Math.max(1, Math.round(durationDays)));
  const due = new Date(start);
  due.setDate(due.getDate() + safeDays);

  const { data: rental, error } = await supabase
    .from('rentals')
    .insert({
      listing_id: listing.id,
      renter_id: user.id,
      owner_id: listing.owner_id,
      start_date: start.toISOString().slice(0, 10),
      due_date: due.toISOString().slice(0, 10),
      rental_fee: listing.rental_price,
      deposit_amount: listing.deposit_amount,
      status: 'requested',
    })
    .select('id')
    .single();

  if (error || !rental) {
    return { ok: false, error: error?.message ?? 'Could not create rental request.' };
  }

  revalidatePath(`/books/${listingId}`);
  revalidatePath('/dashboard');
  return { ok: true, rentalId: rental.id };
}

export async function updateRentalLifecycleAction(
  rentalId: string,
  nextStatus: 'active' | 'return_pending' | 'returned' | 'overdue' | 'disputed' | 'cancelled',
  damageNotes?: string,
) {
  const supabase = await createClient();
  if (!supabase) return { ok: false, error: 'Supabase is not configured.' };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Please log in.' };

  const { data: rental } = await supabase
    .from('rentals')
    .select('id, listing_id, renter_id, owner_id, rental_fee, deposit_amount, status')
    .eq('id', rentalId)
    .single();

  if (!rental || (rental.renter_id !== user.id && rental.owner_id !== user.id)) {
    return { ok: false, error: 'Rental record not found.' };
  }

  const isOwner = rental.owner_id === user.id;

  // Enforce simple role boundaries
  if ((nextStatus === 'active' || nextStatus === 'returned' || nextStatus === 'overdue') && !isOwner) {
    return { ok: false, error: 'Only the book owner can perform this action.' };
  }
  if (nextStatus === 'return_pending' && isOwner) {
    return { ok: false, error: 'Only the renter marks a book ready for return.' };
  }

  const { error } = await supabase
    .from('rentals')
    .update({
      status: nextStatus,
      returned_at: nextStatus === 'returned' ? new Date().toISOString() : null,
      damage_notes: damageNotes?.trim() || null,
    })
    .eq('id', rental.id);

  if (error) return { ok: false, error: error.message };

  if (isOwner && nextStatus === 'active') {
    await supabase
      .from('listings')
      .update({ status: 'rented_out' })
      .eq('id', rental.listing_id)
      .eq('owner_id', user.id);

    await supabase.from('rental_payments').insert([
      {
        rental_id: rental.id,
        payment_type: 'rental_fee',
        amount: rental.rental_fee,
        confirmed_by_owner: true,
      },
      ...(rental.deposit_amount > 0
        ? [
            {
              rental_id: rental.id,
              payment_type: 'deposit_held',
              amount: rental.deposit_amount,
              confirmed_by_owner: true,
            },
          ]
        : []),
    ]);
  }

  if (isOwner && nextStatus === 'returned') {
    await supabase
      .from('listings')
      .update({ status: 'active' })
      .eq('id', rental.listing_id)
      .eq('owner_id', user.id);

    if (rental.deposit_amount > 0) {
      await supabase.from('rental_payments').insert({
        rental_id: rental.id,
        payment_type: 'deposit_refunded',
        amount: rental.deposit_amount,
        confirmed_by_owner: true,
      });
    }
  }

  revalidatePath('/dashboard');
  revalidatePath(`/books/${rental.listing_id}`);
  return { ok: true };
}

const reviewSchema = z.object({
  revieweeId: z.string().uuid(),
  listingId: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional(),
});

export async function submitReviewAction(input: {
  revieweeId: string;
  listingId: string;
  rating: number;
  comment?: string;
}) {
  const supabase = await createClient();
  if (!supabase) return { ok: false, error: 'Supabase is not configured.' };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Please log in to leave a review.' };

  const parsed = reviewSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid review.' };
  }

  const { error } = await supabase.from('reviews').insert({
    reviewer_id: user.id,
    reviewee_id: parsed.data.revieweeId,
    listing_id: parsed.data.listingId,
    rating: parsed.data.rating,
    comment: parsed.data.comment || null,
  });

  if (error) return { ok: false, error: error.message };

  revalidatePath(`/u/${parsed.data.revieweeId}`);
  revalidatePath('/dashboard');
  return { ok: true };
}
