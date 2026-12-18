import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/account/empty-state";
import { ListingPhoto } from "@/components/listing-photo";
import { getAgentListings, reviewLabel } from "@/lib/agent-data";
import { formatPrice } from "@/lib/listings";
import { requireAgent } from "@/lib/supabase/roles";

export const metadata: Metadata = { title: "My listings" };

/* Every listing this agent owns, with its status and numbers. */
export default async function AgentListingsPage({ searchParams }: PageProps<"/dashboard/listings">) {
  const { agent } = await requireAgent();
  const [listings, params] = await Promise.all([getAgentListings(agent.id), searchParams]);

  const live = listings.filter((listing) => listing.reviewStatus === "approved" && listing.availability === "available").length;
  const waiting = listings.filter((listing) => listing.reviewStatus === "pending").length;

  return (
    <div className="flex flex-col gap-5">
      {params.deleted && (
        <p role="status" className="panel px-5 py-4 text-sm text-body">
          Listing deleted.
        </p>
      )}

      {listings.length === 0 ? (
        <EmptyState
          title="No listings yet"
          text="Add your first home. It stays a draft until you send it for approval."
          cta="Add a listing"
          href="/dashboard/listings/new"
        />
      ) : (
        <>
          <p className="text-sm text-body">
            {listings.length} {listings.length === 1 ? "listing" : "listings"} · {live} live
            {waiting > 0 && ` · ${waiting} awaiting approval`}
          </p>
          <ul className="panel flex flex-col px-6 max-sm:px-4">
            {listings.map((listing) => {
              const gone = listing.availability !== "available";
              const badge = gone
                ? { label: listing.availability === "sold" ? "Sold" : "Let", className: "bg-ink text-ivory" }
                : reviewLabel[listing.reviewStatus];
              return (
                <li key={listing.id} className="border-t border-[#efe9de] first:border-t-0">
                  <Link
                    href={`/dashboard/listings/${listing.id}/edit`}
                    className="grid grid-cols-[96px_minmax(0,1fr)_auto] items-center gap-5 py-4 hover:bg-ivory/40 max-md:grid-cols-[72px_minmax(0,1fr)] max-md:gap-x-3.5 max-md:gap-y-2"
                  >
                    <ListingPhoto
                      path={listing.images[0]}
                      alt=""
                      label="No photo"
                      sizes="96px"
                      className="aspect-[4/3] w-[96px] rounded-[10px] max-md:w-[72px]"
                    />
                    <span className="flex min-w-0 flex-col gap-1">
                      <span className="truncate text-[15px] font-semibold">{listing.title}</span>
                      <span className="truncate text-[13px] text-muted">
                        {listing.area}, {listing.city} · {formatPrice(listing)}
                      </span>
                      <span className={`mt-1 self-start rounded-full px-2.5 py-1 text-[11px] font-bold ${badge.className}`}>{badge.label}</span>
                    </span>
                    <span className="flex items-center gap-6 text-center max-md:col-span-2 max-md:justify-start max-md:gap-5 max-md:pl-[86px] max-md:text-left">
                      {[
                        ["Views", listing.views.toLocaleString("en-NG")],
                        ["Saves", listing.saves.toLocaleString("en-NG")],
                        ["Strength", `${listing.strength}%`],
                      ].map(([label, value]) => (
                        <span key={label} className="flex flex-col">
                          <span className="font-serif text-[22px] leading-none font-semibold">{value}</span>
                          <span className="mt-1 text-[11px] text-muted">{label}</span>
                        </span>
                      ))}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
