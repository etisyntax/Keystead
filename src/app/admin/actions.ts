"use server";

import { updateTag } from "next/cache";
import { requireAdmin } from "@/lib/supabase/roles";
import { createServerSupabase } from "@/lib/supabase/server";

/*
  Admin decisions. Each calls a database function that checks the caller
  is an admin again, so these stay safe even if a page check were missed.
*/

export type DecisionResult = { ok?: boolean; error?: string };
export type InviteState = { error?: string; done?: string; key?: number } | undefined;

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/* Adds an agent's email. Whoever signs up with it becomes an agent. */
export async function inviteAgent(_state: InviteState, formData: FormData): Promise<InviteState> {
  await requireAdmin();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const fullName = String(formData.get("full_name") ?? "").trim();
  const agency = String(formData.get("agency") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").replace(/[^\d+]/g, "");

  if (!EMAIL.test(email)) return { error: "Enter a valid email address." };
  if (fullName.length < 2) return { error: "Enter the agent's full name." };
  if (agency.length < 2) return { error: "Enter the agency or company name." };
  if (phone && (phone.length < 7 || phone.length > 20)) return { error: "That phone number doesn't look right." };

  const supabase = await createServerSupabase();
  const { data, error } = await supabase.rpc("invite_agent", {
    p_email: email,
    p_full_name: fullName,
    p_agency: agency,
    p_phone: phone || null,
  });
  if (error) {
    console.error("inviteAgent failed", error.message);
    return { error: "That invite couldn't be saved. Please try again." };
  }

  updateTag("admin-agents");
  const first = fullName.split(" ")[0];
  const done =
    data === "joined"
      ? `${first} already had a Keystead account, so they're an agent now.`
      : data === "already"
        ? `${email} is already an agent.`
        : `Invited. When ${first} signs up with ${email}, they go straight to their agent dashboard.`;
  return { done, key: Date.now() };
}

export async function cancelInvite(email: string): Promise<DecisionResult> {
  await requireAdmin();
  const supabase = await createServerSupabase();
  const { error } = await supabase.rpc("cancel_agent_invite", { p_email: email });
  if (error) {
    console.error("cancelInvite failed", error.message);
    return { error: "Couldn't cancel that invite. Please try again." };
  }
  updateTag("admin-agents");
  return { ok: true };
}

/* Takes an agent's access away. Their homes leave the site but are kept as drafts. */
export async function removeAgent(agentId: string): Promise<DecisionResult> {
  await requireAdmin();
  const supabase = await createServerSupabase();
  const { error } = await supabase.rpc("remove_agent", { p_agent_id: agentId });
  if (error) {
    console.error("removeAgent failed", error.message);
    return { error: "Couldn't remove that agent. Please try again." };
  }
  updateTag("admin-agents");
  updateTag("listings"); // their homes leave the public site straight away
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
