import "server-only";
import { createClient } from "@supabase/supabase-js";

/*
  Supabase client for public data (listings, agents) and for sending enquiries.
  It uses the publishable key, so the database's Row Level Security rules
  decide what it can read and write. No user session is involved yet;
  sign in comes later with @supabase/ssr.

  Why readEnv() instead of process.env.NEXT_PUBLIC_...?
  Next.js copies NEXT_PUBLIC_ values into the code at build time. If a build
  ran before the keys were added on Vercel, that copy is empty forever.
  Looking the name up indirectly makes the server read the real value when
  it runs, so newly added keys work even on an older build.
*/

const readEnv = (name: string) => process.env[name]?.trim() || undefined;

const getConfig = () => ({
  url: readEnv("NEXT_PUBLIC_SUPABASE_URL"),
  key: readEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"),
});

export function isSupabaseConfigured() {
  const { url, key } = getConfig();
  return Boolean(url && key);
}

export function createPublicClient() {
  const { url, key } = getConfig();
  if (!url || !key) {
    throw new Error("Supabase is not configured: set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.");
  }

  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
