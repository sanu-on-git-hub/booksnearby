'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

const messageBodySchema = z
  .string()
  .trim()
  .min(1, 'Message cannot be empty')
  .max(2000, 'Message is too long (max 2000 characters)');

export async function startOrGetConversationAction(listingId: string) {
  const supabase = await createClient();
  if (!supabase) {
    return { ok: false, error: 'Supabase is not configured.' };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { ok: false, error: 'Please log in to message the seller.' };
  }

  const { data: listing, error: listingErr } = await supabase
    .from('listings')
    .select('id, owner_id, status')
    .eq('id', listingId)
    .single();

  if (listingErr || !listing) {
    return { ok: false, error: 'Listing not found.' };
  }

  if (listing.owner_id === user.id) {
    return { ok: false, error: 'You cannot start a buyer chat on your own listing.' };
  }

  const { data: existing } = await supabase
    .from('conversations')
    .select('id')
    .eq('listing_id', listing.id)
    .eq('buyer_id', user.id)
    .maybeSingle();

  if (existing) {
    return { ok: true, conversationId: existing.id };
  }

  const { data: created, error: createErr } = await supabase
    .from('conversations')
    .insert({
      listing_id: listing.id,
      buyer_id: user.id,
      seller_id: listing.owner_id,
    })
    .select('id')
    .single();

  if (createErr || !created) {
    return { ok: false, error: createErr?.message ?? 'Could not open conversation.' };
  }

  revalidatePath('/messages');
  return { ok: true, conversationId: created.id };
}

export async function sendMessageAction(conversationId: string, rawBody: string) {
  const supabase = await createClient();
  if (!supabase) return { ok: false, error: 'Supabase is not configured.' };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Please log in.' };

  const parsed = messageBodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid message.' };
  }

  const { data: conv } = await supabase
    .from('conversations')
    .select('id, buyer_id, seller_id, is_blocked')
    .eq('id', conversationId)
    .single();

  if (!conv || (conv.buyer_id !== user.id && conv.seller_id !== user.id)) {
    return { ok: false, error: 'Conversation not found.' };
  }

  if (conv.is_blocked) {
    return { ok: false, error: 'This conversation is blocked.' };
  }

  const { data: message, error } = await supabase
    .from('messages')
    .insert({
      conversation_id: conversationId,
      sender_id: user.id,
      body: parsed.data,
    })
    .select('id, conversation_id, sender_id, body, read_at, created_at')
    .single();

  if (error || !message) {
    return { ok: false, error: error?.message ?? 'Failed to send message.' };
  }

  revalidatePath(`/messages/${conversationId}`);
  revalidatePath('/messages');
  return { ok: true, message };
}

export async function toggleBlockConversationAction(conversationId: string, block: boolean) {
  const supabase = await createClient();
  if (!supabase) return { ok: false, error: 'Supabase is not configured.' };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Please log in.' };

  const { error } = await supabase
    .from('conversations')
    .update({
      is_blocked: block,
      blocked_by: block ? user.id : null,
    })
    .eq('id', conversationId);

  if (error) return { ok: false, error: error.message };

  revalidatePath(`/messages/${conversationId}`);
  revalidatePath('/messages');
  return { ok: true };
}
