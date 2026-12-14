"use server";

import { updateTag } from "next/cache";
import { requireAdmin } from "@/lib/supabase/roles";
import { createServerSupabase } from "@/lib/supabase/server";

/*
  Admin decisions. Each calls a database function that checks the caller
  is an admin again, so these stay safe even if a page check were missed.
*/

export type DecisionResult = { ok?: boolean; error?: string };

export async function decideApplication(id: string, approve: boolean, note: string): Promise<DecisionResult> {
  await requireAdmin();
  const supabase = await createServerSupabase();
  const { error } = approve
    ? await supabase.rpc("approve_agent_application", { application_id: id })
    : await supabase.rpc("reject_agent_application", { application_id: id, note: note.trim() || null });

  if (error) {
    console.error("decideApplication failed", error.message);
    return { error: "That decision couldn't be saved. Please try again." };
  }
  updateTag("admin-applications");
  return { ok: true };
}

export async function decideListing(id: string, approve: boolean, note: string): Promise<DecisionResult> {
  await requireAdmin();
  if (!approve && note.trim().length < 5) return { error: "Tell the agent what to change, so they can fix it." };

  const supabase = await createServerSupabase();
  const { error } = await supabase.rpc("review_listing", { listing_id: id, approve, note: note.trim() || null });
  if (error) {
    console.error("decideListing failed", error.message);
    return { error: "That decision couldn't be saved. Please try again." };
  }
  updateTag("listings"); // approved homes appear on the public site straight away
  return { ok: true };
}
