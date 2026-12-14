import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createServerSupabase, getCurrentProfile } from "./server";

export type AgentRecord = { id: string; name: string; agency: string; phone: string | null };

/* The signed-in person's agent record, if they are an approved agent. Once per request. */
export const getCurrentAgent = cache(async () => {
  const profile = await getCurrentProfile();
  if (!profile || profile.role !== "agent") return null;

  const supabase = await createServerSupabase();
  const { data } = await supabase
    .from("agents")
    .select("id, name, agency, phone")
    .eq("user_id", profile.user.id)
    .maybeSingle();
  return data ? { profile, agent: data as AgentRecord } : null;
});

/* Agent-only pages call this first. Others are sent where they belong. */
export async function requireAgent() {
  const current = await getCurrentAgent();
  if (current) return current;

  const profile = await getCurrentProfile();
  if (!profile) redirect("/sign-in?next=/dashboard");
  if (profile.role === "admin") redirect("/admin");
  redirect("/become-an-agent");
}

/* Admin-only pages call this first. */
export async function requireAdmin() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/sign-in?next=/admin");
  if (profile.role !== "admin") redirect("/");
  return profile;
}
