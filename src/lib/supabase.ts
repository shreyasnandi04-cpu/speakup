import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/*
  The Supabase project is optional. With no keys the app runs exactly as it
  always has (local-only); classrooms show a "not set up yet" state instead.

  The anon key is designed to be public — every table is guarded by Row Level
  Security (see supabase/classrooms.sql) — so it is fine for it to ship in the
  built site.
*/
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabase: SupabaseClient | null =
  url && anonKey
    ? createClient(url, anonKey, {
        auth: { persistSession: true, autoRefreshToken: true, storageKey: 'speakup.auth' },
      })
    : null;

export const cloudConfigured = supabase !== null;
