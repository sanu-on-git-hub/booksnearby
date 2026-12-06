import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ListingForm } from '@/components/forms/ListingForm';
import { getSupabaseConfig } from '@/lib/supabase/config';
import { createClient } from '@/lib/supabase/server';

export const metadata: Metadata = {
  title: 'List a Book',
};

async function SellFormLoader({
  searchParams,
}: {
  searchParams: Promise<{ title?: string }>;
}) {
  const { title: prefillTitle = '' } = await searchParams;
  const { isConfigured } = getSupabaseConfig();
  const supabase = await createClient();
  const user = supabase ? (await supabase.auth.getUser()).data.user : null;

  if (isConfigured && !user) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-8 text-center">
        <h2 className="text-xl font-bold text-navy">Sign in to list a book</h2>
        <p className="mt-2 text-sm text-muted">
          Create a free account or log in to upload photos and publish books for sale, rent, swap,
          or donation.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            href="/login"
            className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
          >
            Log in
          </Link>
          <Link
            href="/signup"
            className="rounded-xl border border-border px-5 py-2.5 text-sm font-semibold text-navy hover:bg-background"
          >
            Sign up free
          </Link>
        </div>
      </div>
    );
  }

  let defaultCity = 'Pune';
  if (supabase && user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('city')
      .eq('id', user.id)
      .maybeSingle();
    if (profile?.city) defaultCity = profile.city;
  }

  return (
    <ListingForm
      isConfigured={isConfigured}
      userId={user?.id ?? null}
      defaultCity={defaultCity}
      prefillTitle={prefillTitle}
    />
  );
}

export default function SellPage({
  searchParams,
}: {
  searchParams: Promise<{ title?: string }>;
}) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-navy sm:text-3xl">List a Book</h1>
        <p className="mt-1 text-sm text-muted">
          Sell, rent, swap, or donate books to readers in your neighborhood.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="h-96 animate-pulse rounded-2xl border border-border bg-surface" />
        }
      >
        <SellFormLoader searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
