import { type NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

/*
  Opening a saved search: mark it as seen now (so "new homes" resets),
  then go to the results. Security rules mean you can only open your own.
*/
export async function GET(request: NextRequest, { params }: RouteContext<"/account/searches/[id]">) {
  const { id } = await params;
  const supabase = await createServerSupabase();

  const { data } = await supabase
    .from("saved_searches")
    .update({ last_seen_at: new Date().toISOString() })
    .eq("id", id)
    .select("query")
    .maybeSingle();

  const origin = request.nextUrl.origin;
  if (!data) return NextResponse.redirect(`${origin}/account/searches`);
  return NextResponse.redirect(`${origin}/properties${data.query ? `?${data.query}` : ""}`);
}
