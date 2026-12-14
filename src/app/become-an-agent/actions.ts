"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cities } from "@/lib/filters";
import { createServerSupabase } from "@/lib/supabase/server";

export type ApplyState = { error?: string } | undefined;

/*
  Sends (or re-sends, after a rejection) an agent application.
  The database only accepts it as "pending"; an admin decides.
*/
export async function applyAsAgent(_state: ApplyState, formData: FormData): Promise<ApplyState> {
  const fullName = String(formData.get("full_name") ?? "").trim();
  const agency = String(formData.get("agency") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").replace(/[^\d+]/g, "");
  const licence = String(formData.get("licence_number") ?? "").trim();
  const city = String(formData.get("city") ?? "");
  const about = String(formData.get("about") ?? "").trim();

  if (fullName.length < 2) return { error: "Please enter your full name." };
  if (agency.length < 2) return { error: "Please enter your agency or company name." };
  if (phone.length < 7 || phone.length > 20) return { error: "Please enter a phone number we can reach you on." };
  if (!cities.includes(city as (typeof cities)[number])) return { error: "Please choose the city you work in." };
  if (about.length > 1000) return { error: "Keep the description under 1,000 characters." };

  const supabase = await createServerSupabase();
  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;
  if (!user) redirect("/sign-in?next=/become-an-agent");

  const details = {
    full_name: fullName,
    agency,
    phone,
    licence_number: licence || null,
    city,
    about,
    status: "pending",
  };

  const { data: existing } = await supabase
    .from("agent_applications")
    .select("id, status")
    .eq("user_id", user.id)
    .maybeSingle();

  const { error } = existing
    ? await supabase.from("agent_applications").update(details).eq("id", existing.id)
    : await supabase.from("agent_applications").insert({ ...details, user_id: user.id });

  if (error) {
    console.error("applyAsAgent failed", error.message);
    return { error: "Your application could not be sent. Please try again." };
  }

  revalidatePath("/become-an-agent");
  return undefined;
}
