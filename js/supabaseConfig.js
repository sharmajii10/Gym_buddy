// Fill these in with your own free Supabase project's values (Project Settings -> API).
// The anon key is designed to be public/client-side — it's safe to commit, it is
// not a secret the way a service_role key would be. Row Level Security on the
// table is what actually controls access.
export const SUPABASE_URL = 'https://xzxqyhvvkhnmoekxbdow.supabase.co';
export const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inh6eHF5aHZ2a2hubW9la3hiZG93Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU4NjI1NTAsImV4cCI6MjExMTQzODU1MH0.BJbwOCFuJG64vMxegLz01xuZ7jTjI0waLvzzSNqxJK8';
export const SUPABASE_TABLE = 'gym_buddy_sync';

export function isSupabaseConfigured() {
  return (
    typeof SUPABASE_URL === 'string' &&
    SUPABASE_URL.startsWith('http') &&
    typeof SUPABASE_ANON_KEY === 'string' &&
    SUPABASE_ANON_KEY.length > 20
  );
}
