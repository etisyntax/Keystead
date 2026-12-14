import type { Metadata } from "next";
import Link from "next/link";
import { ListingPhoto } from "@/components/listing-photo";
import { getAgentEnquiries, getAgentListings } from "@/lib/agent-data";
import { requireAgent } from "@/lib/supabase/roles";

export const metadata: Metadata = { title: "Agent dashboard" };

/* Agent overview: the numbers, what needs attention, and the latest enquiries. */
export default async function DashboardOverviewPage() {
  const { agent } = await requireAgent();
  const [listings, enquiries] = await Promise.all([getAgentListings(agent.id), getAgentEnquiries(agent.id, 5)]);

  const live = listings.filter((listing) => listing.reviewStatus === "approved" && listing.availability === "available");
  const pending = listings.filter((listing) => listing.reviewStatus === "pending");
  const views = listings.reduce((sum, listing) => sum + listing.views, 0);
  const saves = listings.reduce((sum, listing) => sum + listing.saves, 0);
  const newEnquiries = enquiries.filter((enquiry) => enquiry.status === "new").length;

  // Rejected first, then drafts, then live homes that could be stronger.
  const attention = [
    ...listings.filter((listing) => listing.reviewStatus === "rejected"),
    ...listings.filter((listing) => listing.reviewStatus === "draft"),
    ...live.filter((listing) => listing.strength < 70),
  ].slice(0, 4);

  if (listings.length === 0) {
    return (
      <div className="flex max-w-[620px] flex-col items-start gap-5 py-6">
        <h2 className="font-serif text-[44px] leading-none font-medium">Your first listing starts here</h2>
        <p className="leading-relaxed text-body">
          Add the details, upload a few good photos, and send it for approval. Once it&apos;s live, views, saves and enquiries
          show up on this page.
        </p>
        <Link href="/dashboard/listings/new" className="rounded-full bg-ink px-7 py-4 text-sm font-semibold text-ivory hover:bg-ink-soft">
          Add your first listing
        </Link>
      </div>
    );
  }

  const figures = [
    { label: "Live listings", value: live.length },
    { label: "Awaiting approval", value: pending.length },
    { label: "Views", value: views.toLocaleString("en-NG") },
    { label: "Saves", value: saves.toLocaleString("en-NG") },
    { label: "New enquiries", value: newEnquiries },
  ];

  return (
    <div className="flex flex-col gap-20">
      <dl className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] border-t border-line">
        {figures.map((figure) => (
          <div key={figure.label} className="border-b border-line py-6 pr-6">
            <dt className="eyebrow text-[10px] text-muted">{figure.label}</dt>
            <dd className="mt-2 font-serif text-[52px] leading-none font-medium">{figure.value}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-wrap gap-16">
        <section className="flex min-w-0 flex-[3_1_520px] flex-col gap-6">
          <div className="flex items-end justify-between gap-4">
            <h2 className="font-serif text-[36px] leading-none font-medium">Needs your attention</h2>
            <Link href="/dashboard/listings" className="border-b border-ink-soft pb-1 text-sm font-semibold">
              All listings
            </Link>
          </div>
          {attention.length > 0 ? (
            <ul className="border-t border-line">
              {attention.map((listing) => (
                <li key={listing.id}>
                  <Link
                    href={`/dashboard/listings/${listing.id}/edit`}
                    className="grid grid-cols-[88px_minmax(0,1fr)] items-center gap-5 border-b border-line py-4 hover:bg-white/60"
                  >
                    <ListingPhoto path={listing.images[0]} alt="" label="No photo" sizes="88px" className="aspect-square w-[88px]" />
                    <div className="flex min-w-0 flex-col gap-1">
                      <p className="truncate font-serif text-xl font-medium">{listing.title}</p>
                      <p className="text-sm text-body">
                        {listing.reviewStatus === "rejected"
                          ? `Needs changes${listing.reviewNote ? `: ${listing.reviewNote}` : ""}`
                          : listing.reviewStatus === "draft"
                            ? "Draft. Add photos and send it for approval."
                            : `Listing strength ${listing.strength}%. A few more details will help it stand out.`}
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="leading-relaxed text-body">Everything is in good shape.</p>
          )}
        </section>

        <section className="flex min-w-0 flex-[2_1_340px] flex-col gap-6">
          <div className="flex items-end justify-between gap-4">
            <h2 className="font-serif text-[36px] leading-none font-medium">Latest enquiries</h2>
            <Link href="/dashboard/enquiries" className="border-b border-ink-soft pb-1 text-sm font-semibold">
              Inbox
            </Link>
          </div>
          {enquiries.length > 0 ? (
            <ul className="border-t border-line">
              {enquiries.map((enquiry) => (
                <li key={enquiry.id} className="flex flex-col gap-1 border-b border-line py-4">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="font-semibold">{enquiry.name}</p>
                    {enquiry.status === "new" && (
                      <span className="rounded-full bg-champagne px-2.5 py-0.5 text-[11px] font-semibold text-ink">New</span>
                    )}
                  </div>
                  <p className="truncate text-sm text-muted">{enquiry.listing.title}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="leading-relaxed text-body">No enquiries yet. They arrive here as soon as a buyer gets in touch.</p>
          )}
        </section>
      </div>
    </div>
  );
}
