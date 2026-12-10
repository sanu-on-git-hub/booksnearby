import type { Metadata } from 'next';
import { AuthForm } from '@/components/forms/AuthForm';
import { getSupabaseConfig } from '@/lib/supabase/config';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Sign Up',
};

export default function SignupPage() {
  const { isConfigured, url, anonKey } = getSupabaseConfig();
  return (
    <div className="mx-auto flex max-w-6xl items-center justify-center px-4 py-14 sm:px-6">
      <AuthForm
        mode="signup"
        isConfigured={isConfigured}
        supabaseUrl={url}
        supabaseAnonKey={anonKey}
      />
    </div>
  );
}
