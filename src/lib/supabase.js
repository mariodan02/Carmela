import { createClient } from '@supabase/supabase-js';

// TEAM 2 — Supabase is optional until the team has configured the project.
// Publishable/anon key is OK in the browser WITH RLS. Secret/service-role key is NOT.
const url = import.meta.env.VITE_SUPABASE_URL?.trim();
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();

// Prevent a half-configured installation from silently pretending to be live.
if (Boolean(url) !== Boolean(key)) {
  console.warn('Carmela: configure BOTH Supabase environment variables, or neither.');
}

export const isLiveMode = Boolean(url && key);
export const supabase = isLiveMode
  ? createClient(url, key, {
      auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true },
    })
  : null;
