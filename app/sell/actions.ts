'use server';

import { revalidatePath } from 'next/cache';
import { fuzzCoordinates } from '@/lib/location/privacy';
import { createClient } from '@/lib/supabase/server';
import { createListingSchema, type CreateListingInput } from '@/lib/validation/listing';

export interface CreateListingActionResult {
  ok: boolean;
  error?: string;
  listingId?: string;
}

function buildListingPayload(v: CreateListingInput, fuzzed: { lat: number; lng: number }) {
  const isSale = v.listing_type === 'sale' || v.listing_type === 'both';
  const isRent = v.listing_type === 'rent' || v.listing_type === 'both';

  return {
    title: v.title,
    author: v.author || null,
    isbn: v.isbn || null,
    publisher: v.publisher || null,
    edition: v.edition || null,
    category: v.category,
    language: v.language,
    class_grade: v.class_grade || null,
    board: v.board || null,
    subject: v.subject || v.category,
    condition: v.condition,
    listing_type: v.listing_type,
    sale_price: v.listing_type === 'donate' ? 0 : isSale ? v.sale_price : null,
    rental_price: isRent ? v.rental_price : null,
    rental_period_days: v.rental_period_days,
    deposit_amount: isRent ? v.deposit_amount : 0,
    swap_preferences: v.listing_type === 'swap' ? v.swap_preferences || null : null,
    pickup_delivery: v.pickup_delivery,
    available_qty: v.available_qty,
    description: v.description || null,
    pickup_area: v.pickup_area,
    city: v.city,
    location: `SRID=4326;POINT(${fuzzed.lng} ${fuzzed.lat})`,
    status: v.status,
  };
}

export async function createListingAction(
  input: CreateListingInput,
): Promise<CreateListingActionResult> {
  const supabase = await createClient();
  if (!supabase) {
    return {
      ok: false,
      error: 'Supabase is not configured. Add credentials in .env.local first.',
    };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { ok: false, error: 'Please log in to publish a book listing.' };
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('is_suspended')
    .eq('id', user.id)
    .single();

  if (profile?.is_suspended) {
    return { ok: false, error: 'Your account is currently suspended from posting listings.' };
  }

  const parsed = createListingSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Please check all required listing fields.',
    };
  }

  const v = parsed.data;
  const fuzzed = fuzzCoordinates(v.lat, v.lng);

  const invalidPath = v.images.find((img) => !img.storage_path.startsWith(`${user.id}/`));
  if (invalidPath) {
    return { ok: false, error: 'Invalid image ownership path.' };
  }

  const { data: inserted, error: insertError } = await supabase
    .from('listings')
    .insert({
      owner_id: user.id,
      ...buildListingPayload(v, fuzzed),
    })
    .select('id')
    .single();

  if (insertError || !inserted) {
    return {
      ok: false,
      error: insertError?.message ?? 'Failed to save listing. Please try again.',
    };
  }

  if (v.images.length > 0) {
    const imageRows = v.images.map((img, idx) => ({
      listing_id: inserted.id,
      storage_path: img.storage_path,
      public_url: img.public_url,
      sort_order: idx,
    }));

    const { error: imgError } = await supabase.from('listing_images').insert(imageRows);
    if (imgError) {
      return {
        ok: true,
        listingId: inserted.id,
        error: `Listing created, but saving photo metadata failed: ${imgError.message}`,
      };
    }
  }

  revalidatePath('/marketplace');
  revalidatePath('/dashboard');

  return { ok: true, listingId: inserted.id };
}

export async function updateListingAction(
  listingId: string,
  input: CreateListingInput,
): Promise<CreateListingActionResult> {
  const supabase = await createClient();
  if (!supabase) {
    return { ok: false, error: 'Supabase is not configured.' };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { ok: false, error: 'Please log in to edit this listing.' };
  }

  const parsed = createListingSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Please check all required listing fields.',
    };
  }

  const v = parsed.data;
  const fuzzed = fuzzCoordinates(v.lat, v.lng);

  const { error: updateErr } = await supabase
    .from('listings')
    .update(buildListingPayload(v, fuzzed))
    .eq('id', listingId)
    .eq('owner_id', user.id);

  if (updateErr) {
    return { ok: false, error: updateErr.message };
  }

  revalidatePath(`/books/${listingId}`);
  revalidatePath('/marketplace');
  revalidatePath('/dashboard');

  return { ok: true, listingId };
}
