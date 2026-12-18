import "server-only";
import { createServerSupabase } from "@/lib/supabase/server";

export type AdminOverview = {
  live_listings: number;
  pending_reviews: number;
  agents: number;
  invites_waiting: number;
  buyers: number;
  new_buyers_week: number;
  enquiries_week: number;
  enquiries_unanswered: number;
  views_total: number;
  saves_total: number;
};

export type Member = {
  id: string;
  email: string;
  full_name: string | null;
  role: "user" | "agent" | "admin";
  agency: string | null;
  created_at: string;
  last_sign_in_at: string | null;
  enquiries: number;
  saves: number;
};

export type SiteEnquiry = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  message: string;
  status: "new" | "replied" | "viewing_booked" | "closed";
  created_at: string;
  listing: { id: string; title: string; city: string; agent: { name: string; agency: string } | null } | null;
};

/* The headline figures. Null if the database function isn't set up yet. */
export async function getAdminOverview(): Promise<AdminOverview | null> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.rpc("admin_overview");
  if (error) {
    console.error("admin_overview failed", error.message);
    return null;
  }
  return data as AdminOverview;
}

export async function getMembers(): Promise<Member[]> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.rpc("admin_people");
  if (error) console.error("admin_people failed", error.message);
  return (data ?? []) as Member[];
}

/* Every enquiry on the site, newest first, with the home and its agent. */
export async function getSiteEnquiries(limit?: number): Promise<SiteEnquiry[]> {
  const supabase = await createServerSupabase();
  let query = supabase
    .from("enquiries")
    .select("id, name, email, phone, message, status, created_at, listing:listings (id, title, city, agent:agents (name, agency))")
    .order("created_at", { ascending: false });
  if (limit) query = query.limit(limit);
  const { data } = await query;
  return (data ?? []) as unknown as SiteEnquiry[];
}

export const enquiryStatus: Record<SiteEnquiry["status"], { label: string; className: string }> = {
  new: { label: "Not answered", className: "bg-[#f4ead8] text-bronze" },
  replied: { label: "Replied", className: "bg-[#e8efe9] text-[#24543a]" },
  viewing_booked: { label: "Viewing booked", className: "bg-ink text-ivory" },
  closed: { label: "Closed", className: "bg-sand/60 text-body" },
};

/* Unanswered for more than a day: the agent may need a nudge. */
export const isOverdue = (enquiry: Pick<SiteEnquiry, "status" | "created_at">, now: Date) =>
  enquiry.status === "new" && now.getTime() - new Date(enquiry.created_at).getTime() > 24 * 60 * 60 * 1000;
