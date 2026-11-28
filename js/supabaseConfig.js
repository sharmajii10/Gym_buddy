// Fill these in with your own free Supabase project's values (Project Settings -> API).
// The anon key is designed to be public/client-side — it's safe to commit, it is
// not a secret the way a service_role key would be. Row Level Security on the
// table is what actually controls access.
export const SUPABASE_URL = 'https://xzxqyhvvkhnmoekxbdow.supabase.co';
export const SUPABASE_ANON_KEY = 'sb_publishable_iMd9Txv0UJ8-15usu5DZOA_rmNjn24l';
export const SUPABASE_TABLE = 'gym_buddy_sync';

export function isSupabaseConfigured() {
  return (
    typeof SUPABASE_URL === 'string' &&
    SUPABASE_URL.startsWith('http') &&
    typeof SUPABASE_ANON_KEY === 'string' &&
    SUPABASE_ANON_KEY.length > 20
  );
}
