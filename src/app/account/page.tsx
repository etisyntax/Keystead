import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { RecentlyViewed } from "@/components/account/recently-viewed";
import { loadSavedSearches, SavedSearchRow } from "@/components/account/saved-searches";
import { ListingCard } from "@/components/listing-card";
import { LISTING_COLUMNS, type ListingRow, toListing } from "@/lib/data";
import { createServerSupabase, getCurrentUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Your account" };

type LatestEnquiry = {
  id: string;
  status: "new" | "replied" | "viewing_booked" | "closed";
  created_at: string;
  listing: { id: string; title: string; area: string; city: string } | null;
};

const statusLabel = { new: "Sent", replied: "Agent replied", viewing_booked: "Viewing booked", closed: "Closed" } as const;

/* Account overview: a little of everything, each with a way into its own page. */
export default async function AccountOverviewPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in?next=/account");

  const supabase = await createServerSupabase();
  // Independent lookups, run at the same time.
  const [savedResult, enquiriesResult, searches] = await Promise.all([
    supabase
      .from("saved_listings")
      .select(`created_at, listing:listings (${LISTING_COLUMNS})`, { count: "exact" })
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(3),
    supabase
      .from("enquiries")
      .select("id, status, created_at, listing:listings (id, title, area, city)", { count: "exact" })
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(3),
    loadSavedSearches(user.id, 3),
  ]);

  const saved = ((savedResult.data ?? []) as unknown as { listing: ListingRow | null }[])
    .map((row) => row.listing)
    .filter((row): row is ListingRow => row !== null)
    .map(toListing);
  const enquiries = (enquiriesResult.data ?? []) as unknown as LatestEnquiry[];
  const newMatches = searches.reduce((sum, search) => sum + search.fresh, 0);

  return (
    <div className="flex flex-col gap-24">
      {newMatches > 0 && (
        <Link
          href="/account/searches"
          className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-ink px-8 py-6 text-ivory hover:bg-ink-soft max-sm:px-6"
        >
          <span className="font-serif text-[26px] leading-tight font-medium">
            {newMatches} new {newMatches === 1 ? "home matches" : "homes match"} your saved searches
          </span>
          <span className="text-sm font-semibold text-champagne">See them</span>
        </Link>
      )}

      <Section title="Saved homes" count={savedResult.count ?? 0} href="/account/saved">
        {saved.length > 0 ? (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,320px),1fr))] gap-8">
            {saved.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        ) : (
          <Hint>Tap the heart on any home to keep it here.</Hint>
        )}
      </Section>

      <div className="flex flex-wrap gap-16">
        <Section title="Saved searches" count={searches.length} href="/account/searches" className="flex-[3_1_520px]">
          {searches.length > 0 ? (
            <ul>
              {searches.map((search) => (
                <SavedSearchRow key={search.id} search={search} />
              ))}
            </ul>
          ) : (
            <Hint>On the listings page, tap “Save this search” to follow it.</Hint>
          )}
        </Section>

        <Section title="Enquiries" count={enquiriesResult.count ?? 0} href="/account/enquiries" className="flex-[2_1_320px]">
          {enquiries.length > 0 ? (
            <ul className="border-t border-line">
              {enquiries.map((enquiry) => (
                <li key={enquiry.id} className="flex items-start justify-between gap-4 border-b border-line py-5">
                  <div className="flex min-w-0 flex-col gap-1">
                    <p className="truncate font-serif text-xl font-medium">{enquiry.listing?.title ?? "Listing removed"}</p>
                    <p className="text-sm text-muted">
                      {new Date(enquiry.created_at).toLocaleDateString("en-NG", { day: "numeric", month: "short" })}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-white px-3 py-1 text-xs font-semibold text-body">
                    {statusLabel[enquiry.status]}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <Hint>Book a viewing on any home and you can follow it here.</Hint>
          )}
        </Section>
      </div>

      <Section title="Recently viewed" href="/account/recent">
        <RecentlyViewed limit={3} />
      </Section>
    </div>
  );
}

function Section({
  title,
  count,
  href,
  className = "",
  children,
}: {
  title: string;
  count?: number;
  href: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={`flex min-w-0 flex-col gap-8 ${className}`}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 className="font-serif text-[36px] leading-none font-medium">
          {title}
          {count !== undefined && <span className="text-muted"> ({count})</span>}
        </h2>
        <Link href={href} className="border-b border-ink-soft pb-1 text-sm font-semibold">
          See all
        </Link>
      </div>
      {children}
    </section>
  );
}

function Hint({ children }: { children: ReactNode }) {
  return <p className="max-w-[460px] leading-relaxed text-body">{children}</p>;
}
