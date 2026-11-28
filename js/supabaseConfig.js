// Fill these in with your own free Supabase project's values (Project Settings -> API).
// The anon key is designed to be public/client-side — it's safe to commit, it is
// not a secret the way a service_role key would be. Row Level Security on the
// table is what actually controls access.
export const SUPABASE_URL = 'YOUR_SUPABASE_PROJECT_URL';
export const SUPABASE_ANON_KEY = 'YOUR_SUPABASE_ANON_KEY';
export const SUPABASE_TABLE = 'gym_buddy_sync';

export function isSupabaseConfigured() {
  return (
    typeof SUPABASE_URL === 'string' &&
    SUPABASE_URL.startsWith('http') &&
    typeof SUPABASE_ANON_KEY === 'string' &&
    SUPABASE_ANON_KEY.length > 20
  );
}
