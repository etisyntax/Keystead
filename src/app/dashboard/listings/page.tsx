import type { Metadata } from "next";
import Link from "next/link";
import { ListingPhoto } from "@/components/listing-photo";
import { reviewLabel, getAgentListings } from "@/lib/agent-data";
import { formatPrice } from "@/lib/listings";
import { requireAgent } from "@/lib/supabase/roles";

export const metadata: Metadata = { title: "My listings" };

/* Every listing this agent owns, with its status and numbers. */
export default async function AgentListingsPage({ searchParams }: PageProps<"/dashboard/listings">) {
  const { agent } = await requireAgent();
  const [listings, params] = await Promise.all([getAgentListings(agent.id), searchParams]);

  return (
    <div className="flex flex-col gap-8">
      {params.deleted && (
        <p role="status" className="rounded-xl bg-white px-5 py-4 text-sm text-body">
          Listing deleted.
        </p>
      )}

      {listings.length === 0 ? (
        <div className="flex max-w-[560px] flex-col items-start gap-5 py-6">
          <h2 className="font-serif text-[40px] leading-none font-medium">No listings yet</h2>
          <p className="leading-relaxed text-body">Add your first home. It stays a draft until you send it for approval.</p>
          <Link href="/dashboard/listings/new" className="rounded-full bg-ink px-7 py-4 text-sm font-semibold text-ivory">
            Add a listing
          </Link>
        </div>
      ) : (
        <ul className="border-t border-line">
          {listings.map((listing) => {
            const review = reviewLabel[listing.reviewStatus];
            const gone = listing.availability !== "available";
            return (
              <li
                key={listing.id}
                className="grid grid-cols-[120px_minmax(0,1fr)_auto] items-center gap-6 border-b border-line py-5 max-md:grid-cols-[88px_minmax(0,1fr)]"
              >
                <ListingPhoto
                  path={listing.images[0]}
                  alt=""
                  label="No photo"
                  sizes="120px"
                  className="aspect-[4/3] w-[120px] max-md:w-[88px]"
                />
                <div className="flex min-w-0 flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${review.className}`}>{review.label}</span>
                    {gone && (
                      <span className="rounded-full bg-ink px-3 py-1 text-xs font-semibold text-ivory">
                        {listing.availability === "sold" ? "Sold" : "Let"}
                      </span>
                    )}
                  </div>
                  <Link href={`/dashboard/listings/${listing.id}/edit`} className="truncate font-serif text-2xl font-medium hover:text-bronze">
                    {listing.title}
                  </Link>
                  <p className="text-sm text-muted">
                    {listing.area}, {listing.city} · {formatPrice(listing)}
                  </p>
                </div>
                <div className="flex items-center gap-8 max-md:col-span-2 max-md:justify-between">
                  <dl className="flex gap-6 text-center">
                    {[
                      ["Views", listing.views],
                      ["Saves", listing.saves],
                      ["Strength", `${listing.strength}%`],
                    ].map(([label, value]) => (
                      <div key={label}>
                        <dt className="eyebrow text-[10px] text-muted">{label}</dt>
                        <dd className="font-serif text-2xl font-medium">{value}</dd>
                      </div>
                    ))}
                  </dl>
                  <Link
                    href={`/dashboard/listings/${listing.id}/edit`}
                    className="rounded-full border border-ink-soft px-5 py-2.5 text-sm font-semibold hover:bg-ink hover:text-ivory"
                  >
                    Manage
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
