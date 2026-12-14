import "server-only";
import { createClient } from "@supabase/supabase-js";

/*
  Supabase client for public data (listings, agents) and for sending enquiries.
  It uses the publishable key, so the database's Row Level Security rules
  decide what it can read and write. No user session is involved yet;
  sign in comes later with @supabase/ssr.
*/

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const isSupabaseConfigured = Boolean(url && key);

export function createPublicClient() {
  if (!url || !key) {
    throw new Error("Supabase is not configured: set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.");
  }

  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
