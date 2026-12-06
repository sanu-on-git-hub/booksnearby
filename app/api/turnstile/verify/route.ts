import { NextResponse } from 'next/server';
import { verifyTurnstileToken } from '@/lib/security/turnstile';

export async function POST(request: Request) {
  try {
    const { token } = (await request.json()) as { token?: string };
    const result = await verifyTurnstileToken(token);
    if (!result.ok) {
      return NextResponse.json({ ok: false, error: result.error }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request body' }, { status: 400 });
  }
}
