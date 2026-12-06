/**
 * Server-side Cloudflare Turnstile verification.
 * When TURNSTILE_SECRET_KEY is not configured (e.g. local MVP setup),
 * verification passes gracefully so development is not blocked.
 */
export async function verifyTurnstileToken(token?: string | null): Promise<{
  ok: boolean;
  error?: string;
}> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    return { ok: true };
  }

  if (!token) {
    return { ok: false, error: 'Please complete the human verification check.' };
  }

  try {
    const body = new URLSearchParams({
      secret,
      response: token,
    });

    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });

    const data = (await res.json()) as { success?: boolean };
    if (!data.success) {
      return { ok: false, error: 'Verification failed. Please try again.' };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'Could not verify captcha at the moment.' };
  }
}
