import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ListingCard } from "@/components/listing-card";
import { PhotoSlot } from "@/components/photo-slot";
import { EnquiryForm } from "@/components/properties/enquiry-form";
import { ViewTracker } from "@/components/properties/view-tracker";
import { SaveButton } from "@/components/save-button";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { toSlug } from "@/lib/filters";
import { getAllListingIds, getListing, getSimilarListings } from "@/lib/data";
import { ListingPhoto } from "@/components/listing-photo";
import { formatPrice, statusBadge, typeLabel } from "@/lib/listings";

/*
  Every published listing is built ahead of time as static HTML.
  Listings added later are rendered on their first visit, then cached.
*/
export async function generateStaticParams() {
  const ids = await getAllListingIds();
  // Cache Components needs at least one entry to check the page at build time.
  return (ids.length > 0 ? ids : ["maitama-house"]).map((id) => ({ id }));
}

export async function generateMetadata({ params }: PageProps<"/properties/[id]">): Promise<Metadata> {
  const { id } = await params;
  const result = await getListing(id);
  if (!result) return { title: "Property not found" };
  const { listing } = result;

  return {
    title: listing.title,
    description: `${typeLabel(listing.type)} in ${listing.area}, ${listing.city}. ${formatPrice(listing)}.`,
  };
}

export default async function PropertyPage({ params }: PageProps<"/properties/[id]">) {
  const { id } = await params;
  const result = await getListing(id);
  if (!result) notFound();

  const { listing, agent } = result;
  const similar = await getSimilarListings(listing);
  const isLand = listing.type === "land";
  const facts = isLand
    ? [
        { label: "Type", value: "Land" },
        { label: "Plot size", value: `${listing.size.toLocaleString("en-NG")} m²` },
      ]
    : [
        { label: "Type", value: typeLabel(listing.type) },
        { label: "Bedrooms", value: listing.bedrooms },
        { label: "Bathrooms", value: listing.bathrooms },
        { label: "Interior", value: `${listing.size} m²` },
      ];

  return (
    <>
      <div className="bg-ink pb-2">
        <SiteHeader />
      </div>

      <main className="mx-auto max-w-[1360px] px-10 pt-8 pb-28 max-sm:px-5">
        <ViewTracker listingId={listing.id} />
        <nav aria-label="Breadcrumb" className="mb-6 text-sm text-muted">
          <ol className="flex flex-wrap gap-2">
            <li>
              <Link href="/properties" className="hover:text-ink">Properties</Link> /
            </li>
            <li>
              <Link href={`/properties?city=${toSlug(listing.city)}`} className="hover:text-ink">
                {listing.city}
              </Link>{" "}
              /
            </li>
            <li>
              <Link href={`/properties?city=${toSlug(listing.city)}&location=${toSlug(listing.area)}`} className="hover:text-ink">
                {listing.area}
              </Link>{" "}
              /
            </li>
            <li aria-current="page" className="text-ink-soft">{listing.title}</li>
          </ol>
        </nav>

        {/* Gallery: one large photo and four smaller ones on wide screens. */}
        <div className="grid gap-3 md:grid-cols-4 md:grid-rows-[repeat(2,minmax(0,260px))]">
          <ListingPhoto
            path={listing.images[0]}
            alt={listing.title}
            label="Main photo"
            priority
            sizes="(max-width: 768px) 100vw, 50vw"
            className="aspect-[4/3] md:col-span-2 md:row-span-2 md:aspect-auto"
          />
          {["Living room", "Kitchen", "Bedroom", "Outside"].map((label, index) => (
            <ListingPhoto
              key={label}
              path={listing.images[index + 1]}
              alt={`${listing.title}, photo ${index + 2}`}
              label={label}
              sizes="25vw"
              className="hidden md:flex md:h-full"
            />
          ))}
        </div>
        {listing.images.length > 5 && (
          <p className="mt-3 text-sm text-muted">+ {listing.images.length - 5} more photos</p>
        )}

        <div className="mt-14 flex flex-wrap items-start gap-16">
          <article className="flex min-w-0 flex-[1_1_560px] flex-col gap-10">
            <header className="flex flex-col gap-4">
              <p className="eyebrow text-bronze">
                {listing.area}, {listing.city} · {statusBadge(listing)}
              </p>
              <div className="flex items-start justify-between gap-6">
                <h1 className="font-serif text-[clamp(40px,4.6vw,64px)] leading-none font-medium">{listing.title}</h1>
                <SaveButton listingId={listing.id} title={listing.title} variant="plain" />
              </div>
              <p className="text-body">
                {listing.street}, {listing.area}, {listing.city}
              </p>
              <p className="font-serif text-[40px] font-medium">{formatPrice(listing)}</p>
            </header>

            <dl className="grid grid-cols-[repeat(auto-fit,minmax(140px,1fr))] border-t border-line">
              {facts.map((fact) => (
                <div key={fact.label} className="border-b border-line py-5">
                  <dt className="eyebrow text-[10px] text-muted">{fact.label}</dt>
                  <dd className="mt-1 font-serif text-[28px] font-medium">{fact.value}</dd>
                </div>
              ))}
            </dl>

            <section className="flex flex-col gap-4">
              <h2 className="font-serif text-[32px] font-medium">About this {isLand ? "plot" : "home"}</h2>
              <p className="max-w-[640px] leading-[1.8] whitespace-pre-line text-body">
                {listing.description ||
                  (isLand
                    ? `A ${listing.size.toLocaleString("en-NG")} m² plot on ${listing.street} in ${listing.area}, ready for a family home or a small development.`
                    : `A ${listing.bedrooms} bedroom ${typeLabel(listing.type).toLowerCase()} on ${listing.street}, ${listing.area}, with ${listing.bathrooms} bathrooms across ${listing.size} m².`)}{" "}
                Viewings are arranged directly with the agent, who has been verified by Keystead.
              </p>
            </section>

            <section className="flex flex-col gap-4">
              <h2 className="font-serif text-[32px] font-medium">Features</h2>
              <ul className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-x-8">
                {listing.features.map((feature) => (
                  <li key={feature} className="flex items-center gap-3 border-b border-line py-3.5">
                    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#7a5a2b" strokeWidth="2">
                      <path d="M5 12l5 5 9-10" />
                    </svg>
                    {feature}
                  </li>
                ))}
              </ul>
            </section>

            <section className="flex flex-col gap-4">
              <h2 className="font-serif text-[32px] font-medium">Location</h2>
              <PhotoSlot label={`Map of ${listing.area}`} className="aspect-[16/7] w-full" />
            </section>
          </article>

          {/* Agent and enquiry: sticks beside the details on wide screens. */}
          <aside id="viewing" className="flex-[1_1_340px] scroll-mt-6 lg:sticky lg:top-6">
            <div className="flex flex-col gap-6 rounded-3xl bg-white p-7 shadow-[0_24px_60px_rgba(14,19,17,0.08)]">
              <div className="flex items-center gap-4">
                <div
                  aria-hidden="true"
                  className="flex size-14 items-center justify-center rounded-full bg-ink font-serif text-xl text-champagne-light"
                >
                  {agent.name
                    .split(" ")
                    .map((part) => part[0])
                    .join("")}
                </div>
                <div>
                  <p className="font-semibold">{agent.name}</p>
                  <p className="text-sm text-muted">{agent.agency} · Verified agent</p>
                </div>
              </div>
              <div className="border-t border-line pt-6">
                <h2 className="mb-4 font-serif text-[26px] font-medium">Book a viewing</h2>
                <EnquiryForm listingId={listing.id} propertyTitle={listing.title} agentName={agent.name} />
              </div>
            </div>
          </aside>
        </div>

        <section className="mt-28 flex flex-col gap-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="font-serif text-[48px] leading-none font-medium">You may also like</h2>
            <Link href="/properties" className="border-b border-ink-soft pb-1 text-sm font-semibold">
              All properties
            </Link>
          </div>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,340px),1fr))] gap-8">
            {similar.map((item) => (
              <ListingCard key={item.id} listing={item} />
            ))}
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
