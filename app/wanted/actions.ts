'use server';

import { revalidatePath } from 'next/cache';
import { fuzzCoordinates } from '@/lib/location/privacy';
import { createClient } from '@/lib/supabase/server';
import { wantedRequestSchema, type WantedRequestInput } from '@/lib/validation/listing';

export async function createWantedRequestAction(input: WantedRequestInput) {
  const supabase = await createClient();
  if (!supabase) {
    return { ok: false, error: 'Supabase is not configured yet.' };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { ok: false, error: 'Please log in to post a wanted book request.' };
  }

  const parsed = wantedRequestSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Please check the wanted request details.',
    };
  }

  const v = parsed.data;
  const fuzzed = fuzzCoordinates(v.lat, v.lng);

  const { error } = await supabase.from('wanted_requests').insert({
    user_id: user.id,
    title: v.title,
    author: v.author || null,
    isbn: v.isbn || null,
    category: v.category,
    language: v.language,
    edition_preference: v.edition_preference || null,
    transaction_preference: v.transaction_preference,
    budget: v.budget,
    pickup_area: v.pickup_area,
    city: v.city,
    location: `SRID=4326;POINT(${fuzzed.lng} ${fuzzed.lat})`,
    radius_km: v.radius_km,
    notes: v.notes || null,
    status: 'open',
  });

  if (error) return { ok: false, error: error.message };

  revalidatePath('/wanted');
  revalidatePath('/dashboard');
  return { ok: true };
}

export async function updateWantedStatusAction(
  requestId: string,
  status: 'fulfilled' | 'closed',
) {
  const supabase = await createClient();
  if (!supabase) return { ok: false, error: 'Supabase is not configured.' };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Please log in.' };

  const { error } = await supabase
    .from('wanted_requests')
    .update({ status })
    .eq('id', requestId)
    .eq('user_id', user.id);

  if (error) return { ok: false, error: error.message };

  revalidatePath('/wanted');
  revalidatePath('/dashboard');
  return { ok: true };
}
