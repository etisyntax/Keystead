import { connection } from "next/server";
import { createPublicClient, isSupabaseConfigured } from "@/lib/supabase/public-client";

/*
  Open /api/health to check the live site can reach the database.
  It shows whether the keys are set and how many listings the database
  returns. It never shows the keys themselves.
*/
export async function GET() {
  await connection(); // always run fresh, never from a cached build

  if (!isSupabaseConfigured()) {
    return Response.json(
      { ok: false, supabaseKeys: "missing", hint: "Add both NEXT_PUBLIC_SUPABASE_ variables in Vercel, then redeploy." },
      { status: 503 },
    );
  }

  const { count, error } = await createPublicClient()
    .from("listings")
    .select("id", { count: "exact", head: true })
    .eq("published", true);

  if (error) {
    return Response.json({ ok: false, supabaseKeys: "set", database: "error", detail: error.message }, { status: 503 });
  }

  return Response.json({ ok: true, supabaseKeys: "set", database: "connected", listings: count ?? 0 });
}
