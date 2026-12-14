import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

/*
  Supabase client for the browser. Pages stay static and fast, and
  per-person bits (who is signed in, which homes they saved) load
  after the page appears. Row Level Security keeps each person
  to their own rows.
*/
let client: SupabaseClient | undefined;

export function getBrowserSupabase(): SupabaseClient {
  client ??= createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
  return client;
}
