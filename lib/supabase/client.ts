import { createBrowserClient } from '@supabase/ssr';
import { getSupabaseConfig } from './config';

export function createClient(overrideUrl?: string, overrideAnonKey?: string) {
  const { url: envUrl, anonKey: envAnonKey } = getSupabaseConfig();
  const url = envUrl || overrideUrl || '';
  const anonKey = envAnonKey || overrideAnonKey || '';

  if (
    !url ||
    !anonKey ||
    url.includes('your-project-id') ||
    anonKey.includes('your-supabase-anon-key')
  ) {
    throw new Error('Account authentication is not configured yet.');
  }
  return createBrowserClient(url, anonKey);
}
