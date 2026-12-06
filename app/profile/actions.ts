'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

const profileSchema = z.object({
  display_name: z.string().trim().min(2, 'Display name must be 2–80 characters').max(80),
  city: z.string().trim().max(80).optional().or(z.literal('')),
  neighborhood: z.string().trim().max(120).optional().or(z.literal('')),
  bio: z.string().trim().max(500).optional().or(z.literal('')),
  phone: z.string().trim().max(20).optional().or(z.literal('')),
  show_phone: z.boolean().default(false),
});

export async function updateProfileAction(input: z.infer<typeof profileSchema>) {
  const supabase = await createClient();
  if (!supabase) return { ok: false, error: 'Supabase is not configured.' };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Please log in.' };

  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid profile data.' };
  }

  const { error } = await supabase
    .from('profiles')
    .update({
      display_name: parsed.data.display_name,
      city: parsed.data.city || null,
      neighborhood: parsed.data.neighborhood || null,
      bio: parsed.data.bio || null,
      phone: parsed.data.phone || null,
      show_phone: parsed.data.show_phone,
    })
    .eq('id', user.id);

  if (error) return { ok: false, error: error.message };

  revalidatePath('/profile');
  revalidatePath(`/u/${user.id}`);
  return { ok: true };
}

export async function deleteAccountAction(confirmation: string) {
  if (confirmation.trim() !== 'DELETE') {
    return { ok: false, error: 'Type DELETE exactly to confirm account removal.' };
  }

  const supabase = await createClient();
  if (!supabase) return { ok: false, error: 'Supabase is not configured.' };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Please log in.' };

  const admin = createAdminClient();
  if (!admin) {
    return {
      ok: false,
      error:
        'Account deletion requires SUPABASE_SERVICE_ROLE_KEY on the server. Contact support or add the key in .env.local.',
    };
  }

  // Delete user's uploaded listing photos from storage first
  const { data: files } = await admin.storage.from('listing-photos').list(user.id);
  if (files && files.length > 0) {
    const paths = files.map((f) => `${user.id}/${f.name}`);
    await admin.storage.from('listing-photos').remove(paths);
  }

  const { error: deleteErr } = await admin.auth.admin.deleteUser(user.id);
  if (deleteErr) {
    return { ok: false, error: deleteErr.message };
  }

  await supabase.auth.signOut();
  return { ok: true };
}
