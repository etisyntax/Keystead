import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { type Filters, cities, toSlug } from "./filters";
import * as sample from "./listings";
import type { Agent, Listing } from "./listings";
import { LISTING_COLUMNS, type ListingRow, toListing } from "./listing-row";

export { LISTING_COLUMNS, type ListingRow, toListing };
import { createPublicClient, isSupabaseConfigured } from "./supabase/public-client";

/*
  Every page reads listings through these functions.

  With Supabase configured they query the database; without it (for example
  a fresh clone with no .env.local) they fall back to the sample data, so
  the site still runs.

  "use cache" stores each result, so repeat visits don't hit the database.
  cacheLife("minutes") refreshes it in the background every few minutes, and
  the "listings" tag lets the agent dashboard refresh it instantly later
  with revalidateTag("listings").
*/

const PAGE_SIZE = sample.PAGE_SIZE;

function fail(action: string, error: { message: string }): never {
  throw new Error(`Supabase: could not ${action}. ${error.message}`);
}

/* Minimal shape of a Supabase filter builder, so applyFilters works on any listings query. */
type FilterBuilder = {
  eq(column: string, value: unknown): FilterBuilder;
  gte(column: string, value: unknown): FilterBuilder;
  lte(column: string, value: unknown): FilterBuilder;
  or(filters: string): FilterBuilder;
};

/*
  Adds the search filters to a listings query. Shared by the listings
  page and saved searches, so "matches" always means the same thing.
*/
export function applyFilters<T>(builder: T, filters: Filters): T {
  let query = builder as unknown as FilterBuilder;
  const cityName = filters.city ? cities.find((name) => toSlug(name) === filters.city) : undefined;

  query = query.eq("availability", "available"); // sold and let homes leave search results
  if (filters.mode) query = query.eq("mode", filters.mode);
  if (filters.offPlan) query = query.eq("status", "Off plan");
  if (cityName) query = query.eq("city", cityName);
  if (filters.type) query = query.eq("type", filters.type);
  if (filters.beds) query = query.gte("bedrooms", filters.beds);

  if (filters.location) {
    // Slugs only (letters, numbers, dashes), so nothing can break the filter syntax.
    // "wuse-2" becomes *wuse*2*, which matches "Wuse 2".
    const pattern = `*${toSlug(filters.location).replace(/-/g, "*")}*`;
    if (pattern !== "**") query = query.or(`area.ilike.${pattern},street.ilike.${pattern},city.ilike.${pattern}`);
  }

  if (filters.price) {
    const [min, max] = filters.price.split("-").map((part) => (part ? Number(part) : undefined));
    if (min !== undefined && Number.isFinite(min)) query = query.gte("price", min);
    if (max !== undefined && Number.isFinite(max)) query = query.lte("price", max);
  }

  return query as unknown as T;
}

/*
  For saved searches: how many published homes match, and how many of
  those were listed after "since" (the last time the person looked).
*/
export async function countMatches(filters: Filters, since: string) {
  const client = createPublicClient();
  const base = () =>
    applyFilters(client.from("listings").select("id", { count: "exact", head: true }).eq("published", true), filters);

  const [all, fresh] = await Promise.all([base(), base().gt("created_at", since)]);
  return { total: all.count ?? 0, fresh: fresh.count ?? 0 };
}

export type ListingsPage = { items: Listing[]; total: number; page: number; pageCount: number };

/* Listings page: filtering, sorting and pagination all happen in the database. */
export async function getListings(filters: Filters): Promise<ListingsPage> {
  "use cache";
  cacheLife("minutes");
  cacheTag("listings");

  if (!isSupabaseConfigured()) return sample.queryListings(filters);

  const cityName = filters.city ? cities.find((name) => toSlug(name) === filters.city) : undefined;
  if (filters.city && !cityName) return { items: [], total: 0, page: 1, pageCount: 1 };

  const run = (page: number) => {
    let query = applyFilters(
      createPublicClient().from("listings").select(LISTING_COLUMNS, { count: "exact" }).eq("published", true),
      filters,
    );

    if (filters.sort === "price-asc") query = query.order("price", { ascending: true });
    else if (filters.sort === "price-desc") query = query.order("price", { ascending: false });
    else query = query.order("created_at", { ascending: false });

    return query.order("id").range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  };

  const first = await run(filters.page);
  if (first.error) fail("load listings", first.error);

  const total = first.count ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  // Asked for a page past the end (an old link, say): show the last page instead.
  if (filters.page > pageCount) {
    const last = await run(pageCount);
    if (last.error) fail("load listings", last.error);
    return { items: (last.data as ListingRow[]).map(toListing), total, page: pageCount, pageCount };
  }

  return { items: (first.data as ListingRow[]).map(toListing), total, page: filters.page, pageCount };
}

/* One listing with its agent, for the property page. */
export async function getListing(id: string): Promise<{ listing: Listing; agent: Agent } | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("listings", `listing-${id}`);

  if (!isSupabaseConfigured()) {
    const listing = sample.getListing(id);
    return listing ? { listing, agent: sample.getAgent(listing.agentId) } : null;
  }

  const { data, error } = await createPublicClient()
    .from("listings")
    .select(`${LISTING_COLUMNS}, agent:agents (id, name, agency)`)
    .eq("id", id)
    .eq("published", true)
    .maybeSingle();
  if (error) fail(`load listing ${id}`, error);
  if (!data) return null;

  const row = data as unknown as ListingRow & { agent: Agent };
  return { listing: toListing(row), agent: row.agent };
}

/* Several listings by id, kept in the order asked for (homepage picks). */
export async function getListingsByIds(ids: string[]): Promise<Listing[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("listings");

  if (!isSupabaseConfigured()) return ids.map((id) => sample.getListing(id)).filter((item) => item !== undefined);

  const { data, error } = await createPublicClient()
    .from("listings")
    .select(LISTING_COLUMNS)
    .in("id", ids)
    .eq("published", true);
  if (error) fail("load featured listings", error);

  const byId = new Map((data as ListingRow[]).map((row) => [row.id, toListing(row)]));
  return ids.map((id) => byId.get(id)).filter((item) => item !== undefined);
}

/* "You may also like": same area first, then same city and mode, never the listing itself. */
export async function getSimilarListings(listing: Listing, count = 3): Promise<Listing[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("listings");

  if (!isSupabaseConfigured()) return sample.similarListings(listing, count);

  const { data, error } = await createPublicClient()
    .from("listings")
    .select(LISTING_COLUMNS)
    .eq("city", listing.city)
    .eq("published", true)
    .neq("id", listing.id)
    .order("created_at", { ascending: false })
    .limit(20);
  if (error) fail("load similar listings", error);

  const others = (data as ListingRow[]).map(toListing);
  const sameArea = others.filter((item) => item.area === listing.area);
  const sameMode = others.filter((item) => item.area !== listing.area && item.mode === listing.mode);
  return [...sameArea, ...sameMode].slice(0, count);
}

/* Ids for generateStaticParams, so every property page is prebuilt. */
export async function getAllListingIds(): Promise<string[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("listings");

  if (!isSupabaseConfigured()) return sample.listings.map((listing) => listing.id);

  const { data, error } = await createPublicClient().from("listings").select("id").eq("published", true);
  if (error) fail("load listing ids", error);
  return (data as { id: string }[]).map((row) => row.id);
}

export async function getListingCount(): Promise<number> {
  "use cache";
  cacheLife("minutes");
  cacheTag("listings");

  if (!isSupabaseConfigured()) return sample.listings.length;

  const { count, error } = await createPublicClient()
    .from("listings")
    .select("id", { count: "exact", head: true })
    .eq("published", true);
  if (error) fail("count listings", error);
  return count ?? 0;
}
