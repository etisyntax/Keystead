import Link from "next/link";
import { ListingPhoto } from "@/components/listing-photo";
import { SiteFooter } from "@/components/site-footer";
import { toSlug } from "@/lib/filters";
import { formatPrice, listingFacts } from "@/lib/listings";
import { getListing, getListingCount, getListingsByIds } from "@/lib/data";
import { featuredResidenceId, neighbourhoods, newListingIds } from "@/lib/sample-data";

const container = "mx-auto max-w-[1360px] px-10 max-sm:px-5";

export function Statement() {
  return (
    <section className={`${container} flex flex-wrap gap-10 pt-30`}>
      <p className="eyebrow flex-[1_1_240px] text-bronze">The Keystead standard</p>
      <p className="flex-[3_1_560px] font-serif text-[clamp(32px,3.4vw,48px)] leading-[1.15] font-medium">
        Every home here is listed by an agent whose identity and licence we have checked. Real photos, honest prices,
        and a direct line to the person selling.
      </p>
    </section>
  );
}

export async function FeaturedResidence() {
  const result = await getListing(featuredResidenceId);
  if (!result) return null;
  const home = result.listing;
  const details = [
    { label: "Bedrooms", value: home.bedrooms },
    { label: "Bathrooms", value: home.bathrooms },
    { label: "Interior", value: `${home.size} m²` },
    { label: "Price", value: formatPrice(home) },
  ];

  return (
    <section className={`${container} pt-30`}>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,420px),1fr))] items-center gap-16">
        <ListingPhoto
          path={home.images[0]}
          alt={home.title}
          label="Featured residence photo"
          sizes="(max-width: 900px) 100vw, 640px"
          className="aspect-[5/4] w-full"
        />
        <div className="flex max-w-[480px] flex-col gap-7">
          <p className="eyebrow text-bronze">Featured residence · {home.area}</p>
          <h2 className="font-serif text-[64px] leading-none font-medium max-sm:text-5xl">{home.title}</h2>
          <p className="leading-[1.7] text-body">
            A five bedroom detached home on a quiet close, with a pool, staff quarters and a garden that wraps the ground floor.
          </p>
          <dl className="grid grid-cols-2 border-t border-line">
            {details.map((item) => (
              <div key={item.label} className="border-b border-line py-4">
                <dt className="eyebrow text-[10px] text-muted">{item.label}</dt>
                <dd className="mt-1 font-serif text-[28px] font-medium">{item.value}</dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-wrap gap-3.5">
            <Link href={`/properties/${home.id}`} className="rounded-full bg-ink px-7 py-4 text-sm font-semibold text-ivory hover:bg-ink-soft">
              View residence
            </Link>
            <Link
              href={`/properties/${home.id}#viewing`}
              className="rounded-full border border-ink-soft px-7 py-4 text-sm font-semibold hover:bg-ink hover:text-ivory"
            >
              Book a viewing
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export async function NewListings() {
  const [newListings, totalListings] = await Promise.all([getListingsByIds(newListingIds), getListingCount()]);

  return (
    <section className={`${container} pt-35`}>
      <div className="mb-12 flex flex-wrap items-end justify-between gap-4">
        <h2 className="font-serif text-[56px] leading-none font-medium max-sm:text-[44px]">New to the market</h2>
        <Link href="/properties" className="border-b border-ink-soft pb-1 text-sm font-semibold">
          View all {totalListings} listings
        </Link>
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,320px),1fr))] items-start gap-9">
        {newListings.map((listing, index) => (
          // The middle listing drops lower on wide screens for an editorial rhythm.
          <article key={listing.id} className={`flex flex-col gap-4.5 ${index === 1 ? "lg:pt-18" : ""}`}>
            <Link href={`/properties/${listing.id}`} className="group flex flex-col gap-4.5">
              <ListingPhoto
                path={listing.images[0]}
                alt={listing.title}
                label="Listing photo"
                sizes="(max-width: 768px) 100vw, 420px"
                className="aspect-[4/5] w-full transition-opacity group-hover:opacity-90"
              />
              <div className="flex justify-between gap-3">
                <p className="eyebrow text-bronze">
                  {listing.area} · {listing.status}
                </p>
                <p className="text-[13px] text-muted">{listingFacts(listing)}</p>
              </div>
              <h3 className="font-serif text-[32px] leading-[1.05] font-medium group-hover:text-bronze">{listing.title}</h3>
              <p className="font-semibold">{formatPrice(listing)}</p>
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}

export function Neighbourhoods() {
  return (
    <section className={`${container} flex flex-wrap gap-10 pt-35`}>
      <div className="flex flex-[1_1_340px] flex-col gap-5">
        <p className="eyebrow text-bronze">Neighbourhoods</p>
        <h2 className="font-serif text-[56px] leading-none font-medium max-sm:text-[44px]">Know the street before you visit.</h2>
      </div>
      <ol className="grid min-w-0 flex-[2_1_620px] grid-cols-[repeat(auto-fit,minmax(min(100%,300px),1fr))] gap-x-12">
        {neighbourhoods.map(({ area, city }) => (
          <li key={area} className="border-t border-line [&:nth-last-child(-n+2)]:border-b">
            <Link
              href={`/properties?city=${toSlug(city)}&location=${toSlug(area)}`}
              className="flex items-baseline justify-between gap-4 py-5.5 hover:text-bronze"
            >
              <span className="font-serif text-[34px] leading-tight font-medium">{area}</span>
              <span className="shrink-0 text-[13px] text-muted">{city}</span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

const agentSteps = [
  { numeral: "i.", title: "List with care", text: "Upload photos, set the price and publish once it is approved." },
  { numeral: "ii.", title: "One inbox for enquiries", text: "Every message, tied to the home it is about." },
  { numeral: "iii.", title: "Know what is working", text: "Views, saves and enquiries for each listing." },
];

export function AgentsAndFooter() {
  return (
    <>
      <section className="mt-35 bg-ink text-ivory">
        <div className={`${container} grid grid-cols-[repeat(auto-fit,minmax(min(100%,420px),1fr))] gap-16 py-30`}>
          <div className="flex flex-col gap-6">
            <p className="eyebrow text-champagne">For agents and developers</p>
            <h2 className="font-serif text-[64px] leading-none font-medium max-sm:text-5xl">Your listings deserve a better room.</h2>
            <Link
              href="/agents/apply"
              className="mt-3 self-start rounded-full bg-champagne px-7 py-4 text-sm font-semibold text-ink hover:bg-champagne-light"
            >
              Apply to list on Keystead
            </Link>
          </div>
          <ol>
            {agentSteps.map((step, index) => (
              <li
                key={step.title}
                className={`grid grid-cols-[64px_minmax(0,1fr)] border-t border-night-line py-7 ${
                  index === agentSteps.length - 1 ? "border-b" : ""
                }`}
              >
                <span className="font-serif text-[26px] font-medium text-champagne">{step.numeral}</span>
                <div>
                  <p className="mb-1.5 text-lg font-semibold">{step.title}</p>
                  <p className="text-[15px] leading-relaxed text-night-text">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <SiteFooter />
    </>
  );
}
