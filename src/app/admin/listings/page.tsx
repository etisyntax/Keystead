import type { Metadata } from "next";
import { decideListing } from "@/app/admin/actions";
import { DecisionButtons } from "@/components/admin/decision-buttons";
import { ListingPhoto } from "@/components/listing-photo";
import { LISTING_COLUMNS, type ListingRow, toListing } from "@/lib/listing-row";
import { formatPrice, listingFacts, typeLabel } from "@/lib/listings";
import { requireAdmin } from "@/lib/supabase/roles";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Listing reviews" };

/* Admin: check new listings before they go live. */
export default async function ListingReviewsPage() {
  await requireAdmin();
  const supabase = await createServerSupabase();
  const { data } = await supabase
    .from("listings")
    .select(`${LISTING_COLUMNS}, updated_at, agent:agents (name, agency)`)
    .eq("review_status", "pending")
    .order("updated_at", { ascending: true });

  const rows = (data ?? []) as unknown as (ListingRow & { agent: { name: string; agency: string } | null })[];

  if (rows.length === 0) {
    return (
      <div className="flex max-w-[560px] flex-col gap-3 py-6">
        <h2 className="font-serif text-[40px] leading-none font-medium">All caught up</h2>
        <p className="text-body">No listings are waiting for review.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <h2 className="font-serif text-[40px] leading-none font-medium">
        Waiting for review <span className="text-muted">({rows.length})</span>
      </h2>
      <p className="text-body">Oldest first. Check the photos and details look genuine before approving.</p>
      <ul className="flex flex-col">
        {rows.map((row) => {
          const listing = toListing(row);
          return (
            <li key={listing.id} className="flex flex-col gap-6 border-b border-line py-10 first:pt-2">
              <div className="grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-2">
                {listing.images.length > 0 ? (
                  listing.images.slice(0, 6).map((path, index) => (
                    <ListingPhoto key={path} path={path} alt={`Photo ${index + 1}`} label="" sizes="200px" className="aspect-[4/3]" />
                  ))
                ) : (
                  <p className="text-sm text-[#8a2e12]">No photos</p>
                )}
              </div>
              <div className="flex flex-wrap items-start justify-between gap-6">
                <div className="flex max-w-[720px] flex-col gap-2">
                  <p className="eyebrow text-[11px] text-bronze">
                    {listing.area}, {listing.city} · {listing.status} · {typeLabel(listing.type)}
                  </p>
                  <p className="font-serif text-[32px] leading-tight font-medium">{listing.title}</p>
                  <p className="text-body">
                    {listing.street} · {listingFacts(listing)} · <strong>{formatPrice(listing)}</strong>
                  </p>
                  {row.agent && (
                    <p className="text-sm text-muted">
                      By {row.agent.name}, {row.agent.agency}
                    </p>
                  )}
                  {listing.description && (
                    <p className="mt-2 leading-relaxed whitespace-pre-line text-body">{listing.description}</p>
                  )}
                  {listing.features.length > 0 && <p className="text-sm text-muted">Features: {listing.features.join(", ")}</p>}
                </div>
                <div className="min-w-[280px]">
                  <DecisionButtons
                    decide={decideListing.bind(null, listing.id)}
                    approveLabel="Approve and publish"
                    rejectLabel="Ask for changes"
                    notePlaceholder="For example: the photos look like stock images. Please upload real photos of the property."
                  />
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
