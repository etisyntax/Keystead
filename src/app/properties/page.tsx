import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ListingCard } from "@/components/listing-card";
import { FilterBar } from "@/components/properties/filter-bar";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { SaveSearchButton } from "@/components/properties/save-search-button";
import { type Filters, canonicalQuery, cities, describeFilters, parseFilters, toSlug } from "@/lib/filters";
import { getListings } from "@/lib/data";

export const metadata: Metadata = {
  title: "Homes for sale and rent across Nigeria",
  description: "Browse houses, apartments and land in Lagos, Abuja, Port Harcourt, Ibadan and Enugu.",
};

/*
  The header and footer prerender as static HTML. Everything that depends
  on the search params streams in inside Suspense: Next.js 16 needs that
  boundary for any request data.
*/
export default function PropertiesPage({ searchParams }: PageProps<"/properties">) {
  return (
    <>
      <div className="bg-ink pb-2">
        <SiteHeader />
      </div>
      <main className="min-h-screen">
        <Suspense fallback={<ResultsSkeleton />}>
          <Results searchParams={searchParams} />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}

async function Results({ searchParams }: Pick<PageProps<"/properties">, "searchParams">) {
  const params = await searchParams;
  const filters = parseFilters(params);
  const { items, total, page, pageCount } = await getListings(filters);

  return (
    <>
      <Heading filters={filters} total={total} />
      <div className="mx-auto -mt-16 max-w-[1360px] px-10 max-sm:px-4">
        {/* key remounts the bar when the URL changes, so it always shows the active filters */}
        <FilterBar key={JSON.stringify(filters)} filters={filters} />
      </div>

      <section aria-label="Results" className="mx-auto max-w-[1360px] px-10 pt-14 pb-28 max-sm:px-5">
        {items.length > 0 ? (
          <>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,340px),1fr))] gap-x-8 gap-y-14">
              {items.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
            {pageCount > 1 && <Pagination params={params} page={page} pageCount={pageCount} />}
          </>
        ) : (
          <EmptyState />
        )}
      </section>
    </>
  );
}

function Heading({ filters, total }: { filters: Filters; total: number }) {
  const title = filters.offPlan
    ? "New developments"
    : filters.mode === "buy"
      ? "Homes for sale"
      : filters.mode === "rent"
        ? "Homes to rent"
        : "All homes";

  const place = cities.find((name) => toSlug(name) === filters.city) ?? "Nigeria";

  return (
    <div className="bg-ink pb-28 text-ivory">
      <div className="mx-auto flex max-w-[1360px] flex-wrap items-end justify-between gap-6 px-10 pt-14 max-sm:px-5">
        <div className="flex flex-col gap-4">
          <p className="eyebrow text-champagne">{place}</p>
          <h1 className="font-serif text-[clamp(48px,6vw,88px)] leading-[0.95] font-medium">{title}</h1>
        </div>
        <div className="flex flex-col items-start gap-4 sm:items-end">
          <p aria-live="polite" className="text-night-text">
            {total} {total === 1 ? "home" : "homes"} found
          </p>
          <SaveSearchButton query={canonicalQuery(filters)} name={describeFilters(filters)} />
        </div>
      </div>
    </div>
  );
}

function Pagination({
  params,
  page,
  pageCount,
}: {
  params: Record<string, string | string[] | undefined>;
  page: number;
  pageCount: number;
}) {
  // Keep every active filter and only swap the page number.
  const hrefFor = (target: number) => {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (key !== "page" && typeof value === "string" && value) query.set(key, value);
    }
    if (target > 1) query.set("page", String(target));
    const text = query.toString();
    return text ? `/properties?${text}` : "/properties";
  };

  return (
    <nav aria-label="Pages" className="mt-20 flex items-center justify-center gap-2">
      {page > 1 && (
        <Link href={hrefFor(page - 1)} className="rounded-full border border-line px-5 py-3 text-sm font-semibold hover:bg-white">
          Previous
        </Link>
      )}
      {Array.from({ length: pageCount }, (_, index) => index + 1).map((number) => (
        <Link
          key={number}
          href={hrefFor(number)}
          aria-current={number === page ? "page" : undefined}
          className={`flex size-12 items-center justify-center rounded-full text-sm font-semibold ${
            number === page ? "bg-ink text-ivory" : "border border-line hover:bg-white"
          }`}
        >
          {number}
        </Link>
      ))}
      {page < pageCount && (
        <Link href={hrefFor(page + 1)} className="rounded-full border border-line px-5 py-3 text-sm font-semibold hover:bg-white">
          Next
        </Link>
      )}
    </nav>
  );
}

function EmptyState() {
  return (
    <div className="mx-auto flex max-w-[520px] flex-col items-center gap-5 py-16 text-center">
      <h2 className="font-serif text-4xl font-medium">No homes match those filters</h2>
      <p className="leading-relaxed text-body">Try another area, fewer bedrooms or a wider price range.</p>
      <Link href="/properties" className="rounded-full bg-ink px-7 py-4 text-sm font-semibold text-ivory">
        See all homes
      </Link>
    </div>
  );
}

function ResultsSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="h-[300px] bg-ink" />
      <div className="mx-auto grid max-w-[1360px] grid-cols-[repeat(auto-fill,minmax(min(100%,340px),1fr))] gap-8 px-10 pt-14 max-sm:px-5">
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="aspect-[4/3] animate-pulse bg-sand" />
        ))}
      </div>
    </div>
  );
}
