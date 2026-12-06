'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import type { ListingStatus } from '@/types/domain';

const allowedOwnerStatuses = new Set<ListingStatus>([
  'active',
  'reserved',
  'sold',
  'rented_out',
  'archived',
]);

export async function toggleFavoriteAction(listingId: string) {
  const supabase = await createClient();
  if (!supabase) return { ok: false, error: 'Supabase is not configured.' };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Please log in to save books.' };

  const { data: existing } = await supabase
    .from('favorites')
    .select('listing_id')
    .eq('user_id', user.id)
    .eq('listing_id', listingId)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from('favorites')
      .delete()
      .eq('user_id', user.id)
      .eq('listing_id', listingId);
    if (error) return { ok: false, error: error.message };
    revalidatePath(`/books/${listingId}`);
    revalidatePath('/dashboard');
    return { ok: true, favorited: false };
  }

  const { error } = await supabase
    .from('favorites')
    .insert({ user_id: user.id, listing_id: listingId });
  if (error) return { ok: false, error: error.message };
  revalidatePath(`/books/${listingId}`);
  revalidatePath('/dashboard');
  return { ok: true, favorited: true };
}

export async function updateListingStatusAction(listingId: string, nextStatus: ListingStatus) {
  const supabase = await createClient();
  if (!supabase) return { ok: false, error: 'Supabase is not configured.' };
  if (!allowedOwnerStatuses.has(nextStatus)) {
    return { ok: false, error: 'Invalid listing status.' };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Please log in.' };

  const { error } = await supabase
    .from('listings')
    .update({ status: nextStatus })
    .eq('id', listingId)
    .eq('owner_id', user.id);

  if (error) return { ok: false, error: error.message };

  revalidatePath(`/books/${listingId}`);
  revalidatePath('/marketplace');
  revalidatePath('/dashboard');
  return { ok: true };
}

export async function deleteListingAction(listingId: string) {
  const supabase = await createClient();
  if (!supabase) return { ok: false, error: 'Supabase is not configured.' };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Please log in.' };

  const { data: listing } = await supabase
    .from('listings')
    .select('id, owner_id')
    .eq('id', listingId)
    .eq('owner_id', user.id)
    .single();

  if (!listing) return { ok: false, error: 'Listing not found.' };

  const { data: images } = await supabase
    .from('listing_images')
    .select('storage_path')
    .eq('listing_id', listingId);

  const { error: deleteErr } = await supabase
    .from('listings')
    .delete()
    .eq('id', listingId)
    .eq('owner_id', user.id);

  if (deleteErr) {
    // If referenced by orders/rentals (ON DELETE RESTRICT), archive instead of hard delete
    await supabase
      .from('listings')
      .update({ status: 'archived' })
      .eq('id', listingId)
      .eq('owner_id', user.id);

    revalidatePath(`/books/${listingId}`);
    revalidatePath('/marketplace');
    revalidatePath('/dashboard');
    return {
      ok: true,
      archived: true,
      message: 'Listing has past orders/rentals, so it was archived instead of deleted.',
    };
  }

  if (images && images.length > 0) {
    await supabase.storage
      .from('listing-photos')
      .remove(images.map((i) => i.storage_path));
  }

  revalidatePath('/marketplace');
  revalidatePath('/dashboard');
  return { ok: true, archived: false };
}

const reportSchema = z.object({
  targetType: z.enum(['listing', 'user', 'message']),
  targetId: z.string().uuid('Invalid target reference'),
  reason: z.string().trim().min(3, 'Select or enter a reason').max(120),
  details: z.string().trim().max(1500).optional(),
});

export async function submitReportAction(input: {
  targetType: 'listing' | 'user' | 'message';
  targetId: string;
  reason: string;
  details?: string;
}) {
  const supabase = await createClient();
  if (!supabase) return { ok: false, error: 'Supabase is not configured.' };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Please log in to report a listing.' };

  const parsed = reportSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid report.' };
  }

  const { error } = await supabase.from('reports').insert({
    reporter_id: user.id,
    target_type: parsed.data.targetType,
    target_id: parsed.data.targetId,
    reason: parsed.data.reason,
    details: parsed.data.details || null,
  });

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}
