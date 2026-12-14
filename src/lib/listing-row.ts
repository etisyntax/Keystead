import type { Listing } from "./listings";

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
};

export const LISTING_COLUMNS =
  "id, title, city, area, street, mode, status, type, bedrooms, bathrooms, size_sqm, price, features, agent_id";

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
});
