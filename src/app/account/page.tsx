import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { redirect } from "next/navigation";
import { loadSavedSearches } from "@/components/account/saved-searches";
import { ListingCard } from "@/components/listing-card";
import { ListingPhoto } from "@/components/listing-photo";
import { WorkspaceIcon } from "@/components/workspace/workspace-icon";
import { getListings, LISTING_COLUMNS, type ListingRow, toListing } from "@/lib/data";
import { cities, parseFilters, toSlug } from "@/lib/filters";
import { formatPrice } from "@/lib/listings";
import { createServerSupabase, getCurrentProfile } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Homes for you" };

/*
  Where a signed-in buyer lands: straight onto homes.
  Search first, then what changed for them, their saved homes, and what's new.
*/
export default async function BuyerHomePage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/sign-in?next=/account");
  if (profile.role === "agent") redirect("/dashboard");
  if (profile.role === "admin") redirect("/admin");

  const supabase = await createServerSupabase();
  const [savedResult, searches, latest] = await Promise.all([
    supabase
      .from("saved_listings")
      .select(`created_at, listing:listings (${LISTING_COLUMNS})`, { count: "exact" })
      .eq("user_id", profile.user.id)
      .order("created_at", { ascending: false })
      .limit(8),
    loadSavedSearches(profile.user.id),
    getListings(parseFilters({})),
  ]);

  const saved = ((savedResult.data ?? []) as unknown as { listing: ListingRow | null }[])
    .map((row) => row.listing)
    .filter((row): row is ListingRow => row !== null)
    .map(toListing);
  const savedCount = savedResult.count ?? saved.length;
  const bestSearch = [...searches].sort((a, b) => b.fresh - a.fresh)[0];
  const firstName = profile.fullName.split(" ")[0];

  return (
    <>
      <section className="-mx-10 -mt-9 flex flex-col gap-4 bg-ink px-10 pt-8 pb-7 text-ivory max-sm:-mx-[18px] max-sm:-mt-6 max-sm:px-[18px] max-sm:pt-6 lg:mx-0 lg:mt-0 lg:rounded-3xl lg:p-9">
        <h1 className="font-serif text-[clamp(32px,4vw,44px)] leading-[1.05] font-medium">
          Where are you looking{firstName ? `, ${firstName}` : ""}?
        </h1>
        <Form action="/properties" className="flex max-w-[720px] items-center gap-2.5 rounded-[14px] bg-ivory p-1.5 pl-4 text-muted">
          <WorkspaceIcon name="search" />
          <label htmlFor="home-search" className="sr-only">
            Area, street or city
          </label>
          <input
            id="home-search"
            name="location"
            type="text"
            placeholder="Lekki, Maitama, Woji…"
            className="h-11 min-w-0 flex-1 bg-transparent text-[15px] text-ink-soft outline-none placeholder:text-muted"
          />
          <button type="submit" className="h-11 shrink-0 rounded-[10px] bg-ink px-5 text-sm font-bold text-ivory hover:bg-ink-soft">
            Search
          </button>
        </Form>
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {[
            { label: "Buy", href: "/properties?mode=buy" },
            { label: "Rent", href: "/properties?mode=rent" },
            { label: "New developments", href: "/properties?status=off-plan" },
            ...cities.map((city) => ({ label: city, href: `/properties?city=${toSlug(city)}` })),
          ].map((chip) => (
            <Link
              key={chip.label}
              href={chip.href}
              className="flex h-9 shrink-0 items-center rounded-full border border-night-line px-4 text-[13px] font-semibold hover:border-champagne hover:text-champagne-light"
            >
              {chip.label}
            </Link>
          ))}
        </div>
      </section>

      {bestSearch && bestSearch.fresh > 0 && (
        <Link
          href={`/account/searches/${bestSearch.id}`}
          className="flex items-center gap-3 rounded-[14px] border border-[#e3dccf] bg-white p-4 hover:border-sand"
        >
          <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-bronze" aria-hidden="true" />
          <span className="flex-1 text-sm leading-snug">
            <span className="font-bold">
              {bestSearch.fresh} new {bestSearch.fresh === 1 ? "home" : "homes"}
            </span>{" "}
            match your search &ldquo;{bestSearch.name}&rdquo;
          </span>
          <span className="text-sm font-bold text-bronze">See them</span>
        </Link>
      )}

      {saved.length > 0 && (
        <section className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between">
            <h2 className="text-[17px] font-bold">Your saved homes</h2>
            <Link href="/account/saved" className="text-[13px] font-semibold text-bronze">
              All {savedCount}
            </Link>
          </div>
          <ul className="-mx-1 flex gap-3.5 overflow-x-auto px-1 pb-2">
            {saved.map((listing) => (
              <li key={listing.id} className="w-[170px] shrink-0">
                <Link href={`/properties/${listing.id}`} className="flex flex-col gap-2">
                  <ListingPhoto path={listing.images[0]} alt="" label="Photo coming" sizes="170px" className="h-[120px] w-full rounded-xl" />
                  <span className="line-clamp-2 text-[13px] leading-snug font-semibold">{listing.title}</span>
                  <span className="-mt-1 text-xs text-muted">{formatPrice(listing)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="flex flex-col gap-5">
        <div className="flex items-baseline justify-between">
          <h2 className="text-[17px] font-bold">New on Keystead</h2>
          <Link href="/properties" className="text-[13px] font-semibold text-bronze">
            See all homes
          </Link>
        </div>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-x-7 gap-y-12">
          {latest.items.slice(0, 6).map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </div>
      </section>

      {saved.length === 0 && (
        <p className="text-sm text-body">
          Tip: tap the heart on any home to keep it, and it will show here next time.
        </p>
      )}
    </>
  );
}
