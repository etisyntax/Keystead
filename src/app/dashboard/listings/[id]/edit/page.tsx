import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { updateListing } from "@/app/dashboard/actions";
import { ListingActions } from "@/components/agent/listing-actions";
import { ListingForm } from "@/components/agent/listing-form";
import { PhotoManager, type PhotoRow } from "@/components/agent/photo-manager";
import { type ReviewStatus, reviewLabel } from "@/lib/agent-data";
import { listingStrength } from "@/lib/listing-strength";
import type { Availability, Listing } from "@/lib/listings";
import { requireAgent } from "@/lib/supabase/roles";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Manage listing" };

type EditRow = {
  id: string;
  title: string;
  city: string;
  area: string;
  street: string;
  status: Listing["status"];
  mode: Listing["mode"];
  type: Listing["type"];
  bedrooms: number;
  bathrooms: number;
  size_sqm: number;
  price: number;
  description: string;
  features: string[];
  review_status: ReviewStatus;
  review_note: string | null;
  availability: Availability;
  published: boolean;
  views: number;
  listing_images: PhotoRow[];
};

/* Manage one listing: status, strength, photos, details, actions. */
export default async function EditListingPage({ params, searchParams }: PageProps<"/dashboard/listings/[id]/edit">) {
  const { agent } = await requireAgent();
  const [{ id }, query] = await Promise.all([params, searchParams]);

  const supabase = await createServerSupabase();
  const { data } = await supabase
    .from("listings")
    .select(
      "id, title, city, area, street, status, mode, type, bedrooms, bathrooms, size_sqm, price, description, features, review_status, review_note, availability, published, views, listing_images (id, path, position)",
    )
    .eq("id", id)
    .eq("agent_id", agent.id)
    .maybeSingle();
  if (!data) notFound();

  const listing = data as unknown as EditRow;
  const photos = listing.listing_images ?? [];
  const strength = listingStrength({
    photos: photos.length,
    description: listing.description,
    features: listing.features,
    isLand: listing.type === "land",
  });
  const review = reviewLabel[listing.review_status];

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-3">
        <Link href="/dashboard/listings" className="text-sm font-semibold text-muted hover:text-ink">
          My listings /
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${review.className}`}>{review.label}</span>
          {listing.availability !== "available" && (
            <span className="rounded-full bg-ink px-3 py-1 text-xs font-semibold text-ivory">
              {listing.availability === "sold" ? "Sold" : "Let"}
            </span>
          )}
        </div>
        <h2 className="font-serif text-[clamp(36px,4vw,52px)] leading-none font-medium">{listing.title}</h2>
        {listing.published && (
          <Link href={`/properties/${listing.id}`} className="self-start border-b border-ink-soft pb-0.5 text-sm font-semibold">
            View live page ({listing.views} views)
          </Link>
        )}
      </div>

      {query.created && (
        <p role="status" className="rounded-xl bg-white px-5 py-4 text-sm text-body">
          Details saved as a draft. Now add photos, then send it for approval.
        </p>
      )}
      {listing.review_status === "rejected" && listing.review_note && (
        <p className="rounded-xl bg-[#f6e9e4] px-5 py-4 text-sm leading-relaxed text-[#8a2e12]">
          Our team asked for changes: {listing.review_note}
        </p>
      )}
      {listing.review_status === "pending" && (
        <p className="rounded-xl bg-[#f4ead8] px-5 py-4 text-sm text-bronze">
          This listing is waiting for approval. You can still improve it while you wait.
        </p>
      )}

      <div className="flex flex-wrap items-start gap-10">
        <div className="flex min-w-0 flex-[3_1_560px] flex-col gap-10">
          <section aria-labelledby="photos-heading" className="flex flex-col gap-5 rounded-3xl bg-white p-8 max-sm:p-5">
            <h3 id="photos-heading" className="font-serif text-[30px] leading-none font-medium">
              Photos
            </h3>
            <PhotoManager listingId={listing.id} initial={photos} />
          </section>

          <section aria-labelledby="details-heading" className="flex flex-col gap-5 rounded-3xl bg-white p-8 max-sm:p-5">
            <h3 id="details-heading" className="font-serif text-[30px] leading-none font-medium">
              Details
            </h3>
            <ListingForm
              action={updateListing.bind(null, listing.id)}
              submitLabel="Save changes"
              pendingLabel="Saving…"
              defaults={{
                title: listing.title,
                city: listing.city,
                area: listing.area,
                street: listing.street,
                status: listing.status,
                type: listing.type,
                bedrooms: listing.bedrooms,
                bathrooms: listing.bathrooms,
                size: listing.size_sqm,
                price: Number(listing.price),
                description: listing.description,
                features: listing.features,
              }}
            />
          </section>
        </div>

        <aside className="flex flex-[1_1_300px] flex-col gap-6 lg:sticky lg:top-6">
          <section aria-labelledby="strength-heading" className="flex flex-col gap-4 rounded-3xl bg-ink p-7 text-ivory">
            <div className="flex items-baseline justify-between">
              <h3 id="strength-heading" className="eyebrow text-champagne">
                Listing strength
              </h3>
              <span className="font-serif text-[44px] leading-none">{strength.score}%</span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={strength.score}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Listing strength"
              className="h-2 overflow-hidden rounded-full bg-white/15"
            >
              <div className="h-full rounded-full bg-champagne transition-[width]" style={{ width: `${strength.score}%` }} />
            </div>
            {strength.tips.length > 0 ? (
              <ul className="flex flex-col gap-2 text-sm leading-relaxed text-night-text">
                {strength.tips.map((tip) => (
                  <li key={tip}>{tip}</li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-night-text">This listing is complete. Nice work.</p>
            )}
          </section>

          <section className="rounded-3xl bg-white p-7">
            <ListingActions
              id={listing.id}
              reviewStatus={listing.review_status}
              availability={listing.availability}
              mode={listing.mode}
              photoCount={photos.length}
            />
          </section>
        </aside>
      </div>
    </div>
  );
}
