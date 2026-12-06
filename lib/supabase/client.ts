import { createBrowserClient } from '@supabase/ssr';
import { getSupabaseConfig } from './config';

export function createClient() {
  const { url, anonKey, isConfigured } = getSupabaseConfig();
  if (!isConfigured) {
    throw new Error(
      'Supabase is not configured. Copy .env.example to .env.local and add your project credentials.',
    );
  }
  return createBrowserClient(url, anonKey);
}
