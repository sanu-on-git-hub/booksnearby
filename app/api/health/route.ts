import { NextResponse } from 'next/server';
import { getSupabaseConfig } from '@/lib/supabase/config';
import { createClient } from '@/lib/supabase/server';

export async function GET() {
  const { isConfigured } = getSupabaseConfig();
  if (!isConfigured) {
    return NextResponse.json({
      ok: true,
      mode: 'preview',
      database: 'unconfigured',
    });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json(
      { ok: false, mode: 'live', database: 'unavailable' },
      { status: 503 },
    );
  }

  const { error } = await supabase.from('categories').select('id').limit(1);
  if (error) {
    return NextResponse.json(
      { ok: false, mode: 'live', database: 'error', detail: error.message },
      { status: 503 },
    );
  }

  return NextResponse.json({
    ok: true,
    mode: 'live',
    database: 'ok',
  });
}
