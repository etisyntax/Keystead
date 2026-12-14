"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ListingCard } from "@/components/listing-card";
import { LISTING_COLUMNS, type ListingRow, toListing } from "@/lib/listing-row";
import type { Listing } from "@/lib/listings";
import { clearRecentlyViewed, readRecentlyViewed } from "@/lib/recently-viewed";
import { getBrowserSupabase } from "@/lib/supabase/browser";

/*
  Homes opened recently on this device, newest first.
  The ids live in the browser; the details come fresh from Supabase,
  so a price change or a removed listing shows correctly.
*/
export function RecentlyViewed({ limit, showClear = false }: { limit?: number; showClear?: boolean }) {
  const [listings, setListings] = useState<Listing[] | null>(null);

  useEffect(() => {
    const ids = readRecentlyViewed().slice(0, limit);
    if (ids.length === 0) {
      queueMicrotask(() => setListings([]));
      return;
    }
    getBrowserSupabase()
      .from("listings")
      .select(LISTING_COLUMNS)
      .in("id", ids)
      .eq("published", true)
      .then(({ data }) => {
        const byId = new Map(((data ?? []) as ListingRow[]).map((row) => [row.id, toListing(row)]));
        setListings(ids.map((id) => byId.get(id)).filter((item): item is Listing => item !== undefined));
      });
  }, [limit]);

  if (listings === null) {
    return (
      <div aria-hidden="true" className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,340px),1fr))] gap-8">
        {Array.from({ length: Math.min(limit ?? 3, 3) }, (_, index) => (
          <div key={index} className="aspect-[4/3] animate-pulse bg-sand/60" />
        ))}
      </div>
    );
  }

  if (listings.length === 0) {
    return (
      <div className="flex max-w-[560px] flex-col items-start gap-5 py-4">
        <p className="leading-relaxed text-body">Homes you open will appear here, so you can find your way back to them.</p>
        <Link href="/properties" className="rounded-full bg-ink px-7 py-4 text-sm font-semibold text-ivory hover:bg-ink-soft">
          Browse homes
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-10">
      {showClear && (
        <button
          type="button"
          onClick={() => {
            clearRecentlyViewed();
            setListings([]);
          }}
          className="self-start border-b border-ink-soft pb-0.5 text-sm font-semibold"
        >
          Clear history
        </button>
      )}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,340px),1fr))] gap-x-8 gap-y-14">
        {listings.map((listing) => (
          <ListingCard key={listing.id} listing={listing} />
        ))}
      </div>
    </div>
  );
}
