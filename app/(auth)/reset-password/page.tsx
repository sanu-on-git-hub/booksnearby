import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AuthForm } from '@/components/forms/AuthForm';
import { UpdatePasswordForm } from '@/components/forms/UpdatePasswordForm';
import { getSupabaseConfig } from '@/lib/supabase/config';
import { createClient } from '@/lib/supabase/server';

export const metadata: Metadata = {
  title: 'Reset Password',
};

async function ResetPasswordLoader() {
  const { isConfigured } = getSupabaseConfig();
  const supabase = await createClient();
  const user = supabase ? (await supabase.auth.getUser()).data.user : null;

  if (user) {
    return <UpdatePasswordForm />;
  }

  return <AuthForm mode="reset" isConfigured={isConfigured} />;
}

export default function ResetPasswordPage() {
  return (
    <div className="mx-auto flex max-w-6xl items-center justify-center px-4 py-14 sm:px-6">
      <Suspense fallback={<div className="h-80 w-full max-w-md animate-pulse rounded-2xl bg-surface" />}>
        <ResetPasswordLoader />
      </Suspense>
    </div>
  );
}
