import type { Metadata } from "next";
import Link from "next/link";
import { ListingPhoto } from "@/components/listing-photo";
import { WorkspaceIcon } from "@/components/workspace/workspace-icon";
import { getAgentEnquiries, getAgentListings, reviewLabel } from "@/lib/agent-data";
import { formatPrice } from "@/lib/listings";
import { requireAgent } from "@/lib/supabase/roles";
import { toWhatsApp } from "@/lib/whatsapp";

export const metadata: Metadata = { title: "Agent dashboard" };

/* Greeting and date in Nigerian time, whatever timezone the server runs in. */
function lagosGreeting(now: Date) {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: "Africa/Lagos" }).format(now));
  const date = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "Africa/Lagos" }).format(now);
  return { greeting: hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening", date };
}

function timeAgo(iso: string, now: Date) {
  const minutes = Math.max(1, Math.round((now.getTime() - new Date(iso).getTime()) / 60000));
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  return days === 1 ? "yesterday" : `${days} days ago`;
}

const card = "rounded-[18px] border border-[#e3dccf] bg-white";

/* Agent overview: what's waiting first, then the numbers, enquiries and listings. */
export default async function DashboardOverviewPage() {
  const { agent } = await requireAgent();
  const [listings, enquiries] = await Promise.all([getAgentListings(agent.id), getAgentEnquiries(agent.id, 5)]);

  const now = new Date();
  const { greeting, date } = lagosGreeting(now);
  const firstName = agent.name.split(" ")[0];

  const header = (
    <header className="flex flex-col gap-1.5">
      <p className="text-sm text-muted">{date}</p>
      <h1 className="font-serif text-[clamp(34px,4vw,44px)] leading-none font-medium">
        {greeting}, {firstName}
      </h1>
    </header>
  );

  if (listings.length === 0) {
    return (
      <>
        {header}
        <section className={`${card} flex max-w-[640px] flex-col items-start gap-4 p-8 max-sm:p-6`}>
          <h2 className="font-serif text-[32px] leading-tight font-medium">Your first listing starts here</h2>
          <p className="leading-relaxed text-body">
            Add the details, upload a few good photos and send it for approval. Once it&apos;s live, views, saves and enquiries
            show up on this page.
          </p>
          <Link href="/dashboard/listings/new" className="rounded-xl bg-ink px-6 py-3.5 text-sm font-bold text-ivory hover:bg-ink-soft">
            Add your first listing
          </Link>
        </section>
      </>
    );
  }

  const live = listings.filter((listing) => listing.reviewStatus === "approved" && listing.availability === "available");
  const pending = listings.filter((listing) => listing.reviewStatus === "pending");
  const views = listings.reduce((sum, listing) => sum + listing.views, 0);
  const saves = listings.reduce((sum, listing) => sum + listing.saves, 0);
  const fresh = enquiries.filter((enquiry) => enquiry.status === "new");
  const oldestFresh = fresh.at(-1);

  // Rejected first, then drafts, then live homes that could be stronger.
  const attention = [
    ...listings.filter((listing) => listing.reviewStatus === "rejected"),
    ...listings.filter((listing) => listing.reviewStatus === "draft"),
    ...live.filter((listing) => listing.strength < 70),
  ].slice(0, 3);

  return (
    <>
      {header}

      <section aria-label="At a glance" className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,180px),1fr))] gap-3.5 max-sm:grid-cols-3 max-sm:gap-2.5">
        <Link
          href="/dashboard/enquiries"
          className="flex flex-col gap-2.5 rounded-2xl bg-ink p-5 text-ivory hover:bg-ink-soft max-sm:col-span-3 max-sm:flex-row max-sm:items-center max-sm:gap-4"
        >
          <span className="text-[13px] text-night-text max-sm:order-2 max-sm:flex max-sm:flex-1 max-sm:flex-col">
            <span className="max-sm:text-[15px] max-sm:font-bold max-sm:text-ivory">New enquiries</span>
            {oldestFresh && <span className="hidden text-xs max-sm:block">Oldest waiting {timeAgo(oldestFresh.createdAt, now).replace(" ago", "")}</span>}
          </span>
          <span className="font-serif text-[40px] leading-none font-semibold text-champagne-light max-sm:order-1 max-sm:text-[44px]">{fresh.length}</span>
          <span className="text-xs font-bold text-champagne max-sm:order-3">{fresh.length > 0 ? "Reply now" : "Open inbox"}</span>
        </Link>
        <Figure label="Live homes" value={live.length} note={pending.length > 0 ? `${pending.length} awaiting approval` : "All approved"} />
        <Figure label="Views" value={views.toLocaleString("en-NG")} note="Across all your homes" />
        <Figure label="Saves" value={saves.toLocaleString("en-NG")} note="Buyers who kept a home" />
      </section>

      <div className="flex flex-wrap items-start gap-5">
        <section className={`${card} flex min-w-0 flex-[3_1_520px] flex-col px-6 py-5 max-sm:px-4`}>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-[17px] font-bold">Your listings</h2>
            <Link href="/dashboard/listings" className="text-[13px] font-semibold text-bronze">
              See all {listings.length}
            </Link>
          </div>
          <ul>
            {listings.slice(0, 5).map((listing) => {
              const badge = listing.availability !== "available" ? { label: listing.availability === "sold" ? "Sold" : "Let", className: "bg-sand/60 text-body" } : reviewLabel[listing.reviewStatus];
              return (
                <li key={listing.id}>
                  <Link href={`/dashboard/listings/${listing.id}/edit`} className="flex items-center gap-3.5 border-t border-[#efe9de] py-3 hover:bg-ivory/50">
                    <ListingPhoto path={listing.images[0]} alt="" label="No photo" sizes="64px" className="h-12 w-16 shrink-0 overflow-hidden rounded-lg max-sm:w-14" />
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="truncate text-sm font-semibold">{listing.title}</span>
                      <span className="truncate text-xs text-muted">
                        {listing.city} · {formatPrice(listing)}
                      </span>
                    </span>
                    <span className="w-[76px] text-right text-xs text-muted max-sm:hidden">
                      {listing.views > 0 ? `${listing.views.toLocaleString("en-NG")} views` : "No views yet"}
                    </span>
                    <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${badge.className}`}>{badge.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        <div className="flex min-w-0 flex-[2_1_320px] flex-col gap-5">
          <section className={`${card} flex flex-col px-6 py-5 max-sm:px-4`}>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-[17px] font-bold">Latest enquiries</h2>
              <Link href="/dashboard/enquiries" className="text-[13px] font-semibold text-bronze">
                Inbox
              </Link>
            </div>
            {enquiries.length > 0 ? (
              <ul>
                {enquiries.slice(0, 4).map((enquiry) => (
                  <li key={enquiry.id} className="flex items-center gap-3 border-t border-[#efe9de] py-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f3eadb] text-[13px] font-bold text-bronze">
                      {enquiry.name
                        .split(" ")
                        .slice(0, 2)
                        .map((part) => part[0]?.toUpperCase())
                        .join("")}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="truncate text-sm font-semibold">
                        {enquiry.name} <span className="font-normal text-muted">· {timeAgo(enquiry.createdAt, now)}</span>
                      </span>
                      <span className="truncate text-xs text-muted">{enquiry.message || enquiry.listing.title}</span>
                    </span>
                    {enquiry.status === "new" && <span className="sr-only">New</span>}
                    {enquiry.phone ? (
                      <a
                        href={`https://wa.me/${toWhatsApp(enquiry.phone)}`}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Reply to ${enquiry.name} on WhatsApp`}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line text-[#24543a] hover:bg-ivory"
                      >
                        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                          <path d="M4 20l1.3-3.9A8 8 0 1 1 8 19z" />
                        </svg>
                      </a>
                    ) : (
                      <a
                        href={`mailto:${enquiry.email}`}
                        aria-label={`Email ${enquiry.name}`}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line text-body hover:bg-ivory"
                      >
                        <WorkspaceIcon name="inbox" />
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="border-t border-[#efe9de] pt-3 text-sm leading-relaxed text-body">
                No enquiries yet. They arrive here as soon as a buyer gets in touch.
              </p>
            )}
          </section>

          {attention.length > 0 && (
            <section className="flex flex-col gap-3 rounded-[18px] bg-[#f3eadb] px-5 py-5">
              <h2 className="text-[15px] font-bold">Needs your attention</h2>
              <ul className="flex flex-col gap-3">
                {attention.map((listing) => (
                  <li key={listing.id} className="flex flex-col gap-1">
                    <p className="text-[13px] leading-relaxed text-body">
                      <span className="font-bold text-ink-soft">{listing.title}</span>{" "}
                      {listing.reviewStatus === "rejected"
                        ? `needs changes${listing.reviewNote ? `: ${listing.reviewNote}` : "."}`
                        : listing.reviewStatus === "draft"
                          ? listing.images.length === 0
                            ? "has no photos yet. Homes with 5 or more photos get far more enquiries."
                            : "is still a draft. Send it for approval when it's ready."
                          : `is at ${listing.strength}% strength. A few more details will help it stand out.`}
                    </p>
                    <Link href={`/dashboard/listings/${listing.id}/edit`} className="self-start text-[13px] font-bold text-bronze">
                      {listing.reviewStatus === "draft" && listing.images.length === 0 ? "Add photos" : "Open listing"}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </>
  );
}

function Figure({ label, value, note }: { label: string; value: number | string; note: string }) {
  return (
    <div className={`${card} flex flex-col gap-2.5 p-5 max-sm:rounded-[14px] max-sm:p-3.5`}>
      <span className="text-[13px] text-muted max-sm:order-2 max-sm:text-xs">{label}</span>
      <span className="font-serif text-[40px] leading-none font-semibold max-sm:order-1 max-sm:text-[30px]">{value}</span>
      <span className="text-xs text-muted max-sm:hidden">{note}</span>
    </div>
  );
}
