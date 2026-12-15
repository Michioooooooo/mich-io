import { createBrowserClient } from '@supabase/ssr';

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://eoltvqnwlizaqyefzwgq.supabase.co',
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_W8-akwRboZfZrYVYq-IIHQ_pV7kiJY0'
  );
}
