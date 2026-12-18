import type { Metadata } from "next";
import Link from "next/link";
import { ListingPhoto } from "@/components/listing-photo";
import { enquiryStatus, getAdminOverview, getMembers, getSiteEnquiries, isOverdue } from "@/lib/admin-data";
import { initials, lagosGreeting, timeAgo } from "@/lib/dates";
import { LISTING_COLUMNS, type ListingRow, toListing } from "@/lib/listing-row";
import { requireAdmin } from "@/lib/supabase/roles";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Admin overview" };

const roleLabel = { user: "Buyer", agent: "Agent", admin: "Admin" } as const;

/* The whole site at a glance: what needs a decision first, then the numbers and the latest activity. */
export default async function AdminOverviewPage() {
  const profile = await requireAdmin();
  const supabase = await createServerSupabase();
  const [overview, enquiries, members, pendingResult] = await Promise.all([
    getAdminOverview(),
    getSiteEnquiries(6),
    getMembers(),
    supabase
      .from("listings")
      .select(`${LISTING_COLUMNS}, agent:agents (name, agency)`)
      .eq("review_status", "pending")
      .order("updated_at", { ascending: true })
      .limit(3),
  ]);

  const now = new Date();
  const { greeting, date } = lagosGreeting(now);
  const pending = (pendingResult.data ?? []) as unknown as (ListingRow & { agent: { name: string } | null })[];
  const overdue = enquiries.filter((enquiry) => isOverdue(enquiry, now)).length;
  const firstName = profile.fullName.split(" ")[0];

  return (
    <>
      <header className="flex flex-col gap-1.5">
        <p className="text-sm text-muted">{date}</p>
        <h1 className="font-serif text-[clamp(34px,4vw,44px)] leading-none font-medium">
          {greeting}
          {firstName ? `, ${firstName}` : ""}
        </h1>
      </header>

      {!overview ? (
        <p className="panel px-5 py-4 text-sm leading-relaxed text-body">
          The site figures aren&apos;t set up yet. Run the latest Keystead SQL script in Supabase, then refresh this page.
        </p>
      ) : (
        <section aria-label="At a glance" className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,180px),1fr))] gap-3.5 max-sm:grid-cols-2 max-sm:gap-2.5">
          <Link
            href="/admin/listings"
            className="flex flex-col gap-2.5 rounded-2xl bg-ink p-5 text-ivory hover:bg-ink-soft max-sm:col-span-2"
          >
            <span className="text-[13px] text-night-text">Waiting for review</span>
            <span className="font-serif text-[40px] leading-none font-semibold text-champagne-light">{overview.pending_reviews}</span>
            <span className="text-xs font-bold text-champagne">{overview.pending_reviews > 0 ? "Review now" : "All caught up"}</span>
          </Link>
          <Figure label="Live homes" value={overview.live_listings} note={`${overview.views_total.toLocaleString("en-NG")} views in total`} href="/properties" />
          <Figure
            label="Agents"
            value={overview.agents}
            note={overview.invites_waiting > 0 ? `${overview.invites_waiting} invite${overview.invites_waiting === 1 ? "" : "s"} waiting` : "No invites waiting"}
            href="/admin/agents"
          />
          <Figure label="Buyers" value={overview.buyers} note={`${overview.new_buyers_week} new this week`} href="/admin/users" />
          <Figure
            label="Enquiries, 7 days"
            value={overview.enquiries_week}
            note={overview.enquiries_unanswered > 0 ? `${overview.enquiries_unanswered} not answered yet` : "All answered"}
            href="/admin/enquiries"
          />
        </section>
      )}

      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[3_1_520px] flex-col gap-5">
          <section className="panel flex flex-col px-6 py-5 max-sm:px-4">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-[17px] font-bold">Waiting for review</h2>
              <Link href="/admin/listings" className="text-[13px] font-semibold text-bronze">
                Review queue
              </Link>
            </div>
            {pending.length > 0 ? (
              <ul>
                {pending.map((row) => {
                  const listing = toListing(row);
                  return (
                    <li key={listing.id}>
                      <Link href="/admin/listings" className="flex items-center gap-3.5 border-t border-[#efe9de] py-3 hover:bg-ivory/40">
                        <ListingPhoto path={listing.images[0]} alt="" label="No photo" sizes="64px" className="h-12 w-16 shrink-0 overflow-hidden rounded-lg" />
                        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                          <span className="truncate text-sm font-semibold">{listing.title}</span>
                          <span className="truncate text-xs text-muted">
                            {listing.city}
                            {row.agent && ` · by ${row.agent.name}`}
                          </span>
                        </span>
                        <span className="shrink-0 text-xs font-bold text-bronze">Review</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="border-t border-[#efe9de] pt-3 text-sm text-body">Nothing waiting. New listings appear here first.</p>
            )}
          </section>

          <section className="panel flex flex-col px-6 py-5 max-sm:px-4">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-[17px] font-bold">Latest enquiries</h2>
              <Link href="/admin/enquiries" className="text-[13px] font-semibold text-bronze">
                See all
              </Link>
            </div>
            {enquiries.length > 0 ? (
              <ul>
                {enquiries.map((enquiry) => {
                  const status = isOverdue(enquiry, now) ? { label: "Over a day", className: "bg-[#f6e9e4] text-[#8a2e12]" } : enquiryStatus[enquiry.status];
                  return (
                    <li key={enquiry.id} className="flex items-center gap-3 border-t border-[#efe9de] py-3">
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="truncate text-sm font-semibold">
                          {enquiry.name} <span className="font-normal text-muted">· {timeAgo(enquiry.created_at, now)}</span>
                        </span>
                        <span className="truncate text-xs text-muted">
                          {enquiry.listing?.title ?? "Listing removed"}
                          {enquiry.listing?.agent && ` · ${enquiry.listing.agent.name}`}
                        </span>
                      </span>
                      <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${status.className}`}>{status.label}</span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="border-t border-[#efe9de] pt-3 text-sm text-body">No enquiries yet.</p>
            )}
          </section>
        </div>

        <div className="flex min-w-0 flex-[2_1_320px] flex-col gap-5">
          {overdue > 0 && (
            <section className="flex flex-col gap-2 rounded-[18px] bg-[#f3eadb] px-5 py-5">
              <h2 className="text-[15px] font-bold">Buyers waiting on agents</h2>
              <p className="text-[13px] leading-relaxed text-body">
                {overdue} recent {overdue === 1 ? "enquiry has" : "enquiries have"} gone more than a day without a reply. Slow replies
                cost trust, so it may be worth a nudge.
              </p>
              <Link href="/admin/enquiries?show=overdue" className="self-start text-[13px] font-bold text-bronze">
                See which
              </Link>
            </section>
          )}

          <section className="panel flex flex-col px-6 py-5 max-sm:px-4">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-[17px] font-bold">Newest members</h2>
              <Link href="/admin/users" className="text-[13px] font-semibold text-bronze">
                All {members.length}
              </Link>
            </div>
            <ul>
              {members.slice(0, 5).map((member) => (
                <li key={member.id} className="flex items-center gap-3 border-t border-[#efe9de] py-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f3eadb] text-[13px] font-bold text-bronze">
                    {initials(member.full_name || member.email)}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="truncate text-sm font-semibold">{member.full_name || member.email}</span>
                    <span className="truncate text-xs text-muted">Joined {timeAgo(member.created_at, now)}</span>
                  </span>
                  <span className="shrink-0 text-xs font-semibold text-muted">{roleLabel[member.role]}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}

function Figure({ label, value, note, href }: { label: string; value: number; note: string; href: string }) {
  return (
    <Link href={href} className="panel flex flex-col gap-2.5 p-5 hover:border-sand max-sm:p-3.5">
      <span className="text-[13px] text-muted max-sm:text-xs">{label}</span>
      <span className="font-serif text-[40px] leading-none font-semibold max-sm:text-[30px]">{value.toLocaleString("en-NG")}</span>
      <span className="text-xs text-muted">{note}</span>
    </Link>
  );
}
