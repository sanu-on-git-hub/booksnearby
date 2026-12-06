import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ProfileForm } from '@/components/forms/ProfileForm';
import { createClient } from '@/lib/supabase/server';

export const metadata: Metadata = {
  title: 'Profile Settings',
};

async function ProfileLoader() {
  const supabase = await createClient();
  if (!supabase) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-8 text-center text-sm text-muted">
        Connect Supabase in <code className="rounded bg-slate-100 px-1">.env.local</code> to manage
        your profile.
      </div>
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-8 text-center">
        <p className="text-base font-bold text-navy">Sign in to edit your profile</p>
        <Link
          href="/login"
          className="mt-4 inline-flex rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white"
        >
          Log in
        </Link>
      </div>
    );
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('display_name, city, neighborhood, bio, phone, show_phone')
    .eq('id', user.id)
    .single();

  return (
    <ProfileForm
      initialProfile={{
        display_name: profile?.display_name ?? user.email?.split('@')[0] ?? 'Student',
        city: profile?.city ?? '',
        neighborhood: profile?.neighborhood ?? '',
        bio: profile?.bio ?? '',
        phone: profile?.phone ?? '',
        show_phone: Boolean(profile?.show_phone),
      }}
    />
  );
}

export default function ProfilePage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="mb-6 text-2xl font-bold text-navy sm:text-3xl">Profile &amp; Account</h1>
      <Suspense fallback={<div className="h-80 animate-pulse rounded-2xl bg-surface" />}>
        <ProfileLoader />
      </Suspense>
    </div>
  );
}
