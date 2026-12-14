import Link from "next/link";
import { ListingPhoto } from "@/components/listing-photo";
import { SaveButton } from "@/components/save-button";
import { type Listing, formatPrice, listingFacts, statusBadge } from "@/lib/listings";

/*
  One listing in a grid. The save button sits beside the link, not inside it,
  so tapping the heart never opens the property by accident.
*/
export function ListingCard({ listing }: { listing: Listing }) {
  return (
    <article className="relative flex flex-col">
      <Link href={`/properties/${listing.id}`} className="group flex flex-col gap-4">
        <div className="relative overflow-hidden">
          <ListingPhoto
            path={listing.images[0]}
            alt={listing.title}
            label="Listing photo"
            sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 420px"
            className="aspect-[4/3] w-full transition-transform duration-500 group-hover:scale-[1.02]"
          />
          <span className="absolute top-4 left-4 rounded-full bg-ivory/90 px-3 py-1.5 text-xs font-semibold text-ink backdrop-blur">
            {statusBadge(listing)}
          </span>
        </div>
        <div className="flex flex-col gap-2">
          <p className="eyebrow text-[11px] text-bronze">
            {listing.area}, {listing.city}
          </p>
          <h3 className="font-serif text-[28px] leading-[1.05] font-medium group-hover:text-bronze">{listing.title}</h3>
          <p className="text-[13px] text-muted">{listingFacts(listing)}</p>
          <p className="mt-1 text-[17px] font-semibold">{formatPrice(listing)}</p>
        </div>
      </Link>
      <div className="absolute top-3 right-3">
        <SaveButton listingId={listing.id} title={listing.title} />
      </div>
    </article>
  );
}
