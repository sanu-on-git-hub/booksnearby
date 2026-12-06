import type { Metadata } from 'next';
import { AuthForm } from '@/components/forms/AuthForm';
import { getSupabaseConfig } from '@/lib/supabase/config';

export const metadata: Metadata = {
  title: 'Log In',
};

export default function LoginPage() {
  const { isConfigured } = getSupabaseConfig();
  return (
    <div className="mx-auto flex max-w-6xl items-center justify-center px-4 py-14 sm:px-6">
      <AuthForm mode="login" isConfigured={isConfigured} />
    </div>
  );
}
