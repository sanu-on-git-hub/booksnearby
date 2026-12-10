'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { TurnstileWidget } from '@/components/forms/TurnstileWidget';
import { createClient } from '@/lib/supabase/client';
import { loginSchema, resetRequestSchema, signupSchema } from '@/lib/validation/auth';

interface AuthFormProps {
  mode: 'login' | 'signup' | 'reset';
  isConfigured: boolean;
  supabaseUrl?: string;
  supabaseAnonKey?: string;
}

export function AuthForm({
  mode,
  isConfigured,
  supabaseUrl,
  supabaseAnonKey,
}: AuthFormProps) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState('');
  const [city, setCity] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!isConfigured) {
      setError('Account sign-in is temporarily unavailable. Please try again in a moment.');
      return;
    }

    setLoading(true);
    try {
      if (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY) {
        const verifyRes = await fetch('/api/turnstile/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: turnstileToken }),
        });
        if (!verifyRes.ok) {
          const data = (await verifyRes.json()) as { error?: string };
          setError(data.error ?? 'Human verification failed.');
          return;
        }
      }

      const supabase = createClient(supabaseUrl, supabaseAnonKey);

      if (mode === 'login') {
        const parsed = loginSchema.safeParse({ email, password });
        if (!parsed.success) {
          setError(parsed.error.issues[0]?.message ?? 'Invalid login details');
          return;
        }
        const { error: signInError } = await supabase.auth.signInWithPassword(parsed.data);
        if (signInError) {
          setError(signInError.message);
          return;
        }
        router.push('/marketplace');
        router.refresh();
      } else if (mode === 'signup') {
        const parsed = signupSchema.safeParse({ displayName, email, password, city });
        if (!parsed.success) {
          setError(parsed.error.issues[0]?.message ?? 'Invalid signup details');
          return;
        }
        const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
          email: parsed.data.email,
          password: parsed.data.password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback`,
            data: {
              display_name: parsed.data.displayName,
              city: parsed.data.city || null,
            },
          },
        });
        if (signUpError) {
          setError(signUpError.message);
          return;
        }
        if (signUpData.session) {
          router.push('/marketplace');
          router.refresh();
          return;
        }
        setSuccess(
          'Account created! Please check your email inbox to verify your address before signing in.',
        );
      } else {
        const parsed = resetRequestSchema.safeParse({ email });
        if (!parsed.success) {
          setError(parsed.error.issues[0]?.message ?? 'Invalid email');
          return;
        }
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(
          parsed.data.email,
          { redirectTo: `${window.location.origin}/auth/callback?next=/reset-password` },
        );
        if (resetError) {
          setError(resetError.message);
          return;
        }
        setSuccess('Password reset instructions have been sent to your email.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-sm sm:p-8">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-navy">
          {mode === 'login' && 'Welcome back to BooksNearbyMe'}
          {mode === 'signup' && 'Create your BooksNearbyMe account'}
          {mode === 'reset' && 'Reset your password'}
        </h1>
        <p className="mt-1.5 text-sm text-muted">
          {mode === 'login' && 'Log in to manage your books and message local sellers.'}
          {mode === 'signup' && 'Join free with email — no phone OTP or hidden fees.'}
          {mode === 'reset' && 'Enter your email and we will send a recovery link.'}
        </p>
      </div>

      {!isConfigured && (
        <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <span>Sign-in is temporarily unavailable while maintenance completes.</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="mt-5 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <span>{success}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        {mode === 'signup' && (
          <>
            <div>
              <label htmlFor="displayName" className="block text-sm font-medium text-navy">
                Display Name
              </label>
              <input
                id="displayName"
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Aarav Sharma"
                className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm text-navy focus:border-primary focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="city" className="block text-sm font-medium text-navy">
                City <span className="text-xs font-normal text-muted">(optional)</span>
              </label>
              <input
                id="city"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Pune, Bengaluru, Delhi"
                className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm text-navy focus:border-primary focus:outline-none"
              />
            </div>
          </>
        )}

        <div>
          <label htmlFor="email" className="block text-sm font-medium text-navy">
            Email address
          </label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm text-navy focus:border-primary focus:outline-none"
          />
        </div>

        {mode !== 'reset' && (
          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="password" className="block text-sm font-medium text-navy">
                Password
              </label>
              {mode === 'login' && (
                <Link href="/reset-password" className="text-xs font-medium text-primary hover:underline">
                  Forgot password?
                </Link>
              )}
            </div>
            <input
              id="password"
              type="password"
              required
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === 'signup' ? 'At least 8 characters' : '••••••••'}
              className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm text-navy focus:border-primary focus:outline-none"
            />
          </div>
        )}

        <TurnstileWidget onVerify={setTurnstileToken} />

        <button
          type="submit"
          disabled={loading}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-white transition-colors hover:bg-primary-hover disabled:opacity-60"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          {mode === 'login' && 'Log in'}
          {mode === 'signup' && 'Create free account'}
          {mode === 'reset' && 'Send reset link'}
        </button>
      </form>

      <div className="mt-6 border-t border-border pt-4 text-center text-sm text-muted">
        {mode === 'login' && (
          <>
            New to BooksNearbyMe?{' '}
            <Link href="/signup" className="font-semibold text-primary hover:underline">
              Create an account
            </Link>
          </>
        )}
        {mode === 'signup' && (
          <>
            Already have an account?{' '}
            <Link href="/login" className="font-semibold text-primary hover:underline">
              Log in
            </Link>
          </>
        )}
        {mode === 'reset' && (
          <Link href="/login" className="font-semibold text-primary hover:underline">
            Back to log in
          </Link>
        )}
      </div>
    </div>
  );
}
