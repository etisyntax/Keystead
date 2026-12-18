import type { Availability, Listing } from "./listings";

/*
  How a listing row looks in Supabase, and how it maps to the Listing
  shape the pages use. Shared by server pages and browser components.
*/

export type ListingRow = {
  id: string;
  title: string;
  city: Listing["city"];
  area: string;
  street: string;
  mode: Listing["mode"];
  status: Listing["status"];
  type: Listing["type"];
  bedrooms: number;
  bathrooms: number;
  size_sqm: number;
  price: number;
  features: string[];
  agent_id: string;
  availability?: Availability;
  description?: string;
  listing_images?: { path: string; position: number }[];
};

// listing_images is embedded so every card can show its cover photo.
export const LISTING_COLUMNS =
  "id, title, city, area, street, mode, status, type, bedrooms, bathrooms, size_sqm, price, features, agent_id, availability, description, listing_images (path, position)";

export const toListing = (row: ListingRow): Listing => ({
  id: row.id,
  title: row.title,
  city: row.city,
  area: row.area,
  street: row.street,
  mode: row.mode,
  status: row.status,
  type: row.type,
  bedrooms: row.bedrooms,
  bathrooms: row.bathrooms,
  size: row.size_sqm,
  price: Number(row.price),
  features: row.features ?? [],
  agentId: row.agent_id,
  availability: row.availability ?? "available",
  description: row.description ?? "",
  images: [...(row.listing_images ?? [])].sort((a, b) => a.position - b.position).map((image) => image.path),
});

/* Public web address of a photo in the listing-photos storage bucket. */
/* Agents' uploads live in Supabase storage. Sample homes use full links to free Unsplash photos. */
export const photoUrl = (path: string) =>
  path.startsWith("https://") ? path : `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/listing-photos/${path}`;
