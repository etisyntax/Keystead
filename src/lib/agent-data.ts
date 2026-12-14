import "server-only";
import { listingStrength } from "./listing-strength";
import type { Availability, Listing } from "./listings";
import { createServerSupabase } from "./supabase/server";

export type ReviewStatus = "draft" | "pending" | "approved" | "rejected";

export type AgentListing = {
  id: string;
  title: string;
  city: string;
  area: string;
  status: Listing["status"];
  type: Listing["type"];
  price: number;
  mode: Listing["mode"];
  reviewStatus: ReviewStatus;
  reviewNote: string | null;
  availability: Availability;
  published: boolean;
  views: number;
  saves: number;
  images: string[];
  strength: number;
  updatedAt: string;
};

/* The signed-in agent's listings with views, saves and strength. Not cached: it's their live workspace. */
export async function getAgentListings(agentId: string): Promise<AgentListing[]> {
  const supabase = await createServerSupabase();
  const [listingsResult, savesResult] = await Promise.all([
    supabase
      .from("listings")
      .select(
        "id, title, city, area, status, type, price, mode, review_status, review_note, availability, published, views, description, features, updated_at, listing_images (path, position)",
      )
      .eq("agent_id", agentId)
      .order("updated_at", { ascending: false }),
    supabase.rpc("my_listing_saves"),
  ]);

  const saves = new Map(((savesResult.data ?? []) as { listing_id: string; saves: number }[]).map((row) => [row.listing_id, Number(row.saves)]));

  type Row = {
    id: string;
    title: string;
    city: string;
    area: string;
    status: Listing["status"];
    type: Listing["type"];
    price: number;
    mode: Listing["mode"];
    review_status: ReviewStatus;
    review_note: string | null;
    availability: Availability;
    published: boolean;
    views: number;
    description: string;
    features: string[];
    updated_at: string;
    listing_images: { path: string; position: number }[];
  };

  return ((listingsResult.data ?? []) as Row[]).map((row) => {
    const images = [...(row.listing_images ?? [])].sort((a, b) => a.position - b.position).map((image) => image.path);
    return {
      id: row.id,
      title: row.title,
      city: row.city,
      area: row.area,
      status: row.status,
      type: row.type,
      price: Number(row.price),
      mode: row.mode,
      reviewStatus: row.review_status,
      reviewNote: row.review_note,
      availability: row.availability,
      published: row.published,
      views: row.views,
      saves: saves.get(row.id) ?? 0,
      images,
      strength: listingStrength({
        photos: images.length,
        description: row.description ?? "",
        features: row.features ?? [],
        isLand: row.type === "land",
      }).score,
      updatedAt: row.updated_at,
    };
  });
}

export type AgentEnquiry = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  message: string;
  status: "new" | "replied" | "viewing_booked" | "closed";
  createdAt: string;
  listing: { id: string; title: string; area: string; city: string };
};

/* Enquiries on this agent's listings, newest first. */
export async function getAgentEnquiries(agentId: string, limit?: number): Promise<AgentEnquiry[]> {
  const supabase = await createServerSupabase();
  let query = supabase
    .from("enquiries")
    .select("id, name, email, phone, message, status, created_at, listing:listings!inner (id, title, area, city, agent_id)")
    .eq("listing.agent_id", agentId)
    .order("created_at", { ascending: false });
  if (limit) query = query.limit(limit);

  const { data } = await query;
  type Row = Omit<AgentEnquiry, "createdAt" | "listing"> & {
    created_at: string;
    listing: AgentEnquiry["listing"];
  };
  return ((data ?? []) as unknown as Row[]).map((row) => ({ ...row, createdAt: row.created_at }));
}

export const reviewLabel: Record<ReviewStatus, { label: string; className: string }> = {
  draft: { label: "Draft", className: "bg-sand/60 text-body" },
  pending: { label: "Awaiting approval", className: "bg-[#f4ead8] text-bronze" },
  approved: { label: "Live", className: "bg-[#e8efe9] text-[#24543a]" },
  rejected: { label: "Needs changes", className: "bg-[#f6e9e4] text-[#8a2e12]" },
};
