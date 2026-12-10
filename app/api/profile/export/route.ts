import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET() {
  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Supabase is not configured.' }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const [
    { data: profile },
    { data: listings },
    { data: favorites },
    { data: wantedRequests },
    { data: sentMessages },
  ] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
    supabase.from('listings').select('*').eq('owner_id', user.id),
    supabase.from('favorites').select('*').eq('user_id', user.id),
    supabase.from('wanted_requests').select('*').eq('user_id', user.id),
    supabase.from('messages').select('id, conversation_id, body, created_at').eq('sender_id', user.id),
  ]);

  const exportPayload = {
    exported_at: new Date().toISOString(),
    account_email: user.email,
    profile,
    listings: listings ?? [],
    favorites: favorites ?? [],
    wanted_requests: wantedRequests ?? [],
    sent_messages: sentMessages ?? [],
  };

  return new NextResponse(JSON.stringify(exportPayload, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': 'attachment; filename="booksnearbyme-my-data.json"',
    },
  });
}
