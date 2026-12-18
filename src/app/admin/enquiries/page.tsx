import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/account/empty-state";
import { enquiryStatus, getSiteEnquiries, isOverdue } from "@/lib/admin-data";
import { initials, timeAgo } from "@/lib/dates";
import { requireAdmin } from "@/lib/supabase/roles";

export const metadata: Metadata = { title: "All enquiries" };

/* Every enquiry on the site, so you can see which agents reply and which leave buyers waiting. */
export default async function AdminEnquiriesPage({ searchParams }: PageProps<"/admin/enquiries">) {
  await requireAdmin();
  const [enquiries, params] = await Promise.all([getSiteEnquiries(200), searchParams]);
  const now = new Date();
  const overdueOnly = params.show === "overdue";
  const overdueCount = enquiries.filter((enquiry) => isOverdue(enquiry, now)).length;
  const shown = overdueOnly ? enquiries.filter((enquiry) => isOverdue(enquiry, now)) : enquiries;

  return (
    <div className="flex flex-col gap-5">
      <nav aria-label="Filter enquiries" className="flex flex-wrap gap-2">
        <Link
          href="/admin/enquiries"
          aria-current={!overdueOnly ? "page" : undefined}
          className={`flex h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold ${!overdueOnly ? "bg-ink text-ivory" : "border border-line bg-white text-body"}`}
        >
          All <span className={!overdueOnly ? "text-champagne-light" : "text-muted"}>{enquiries.length}</span>
        </Link>
        <Link
          href="/admin/enquiries?show=overdue"
          aria-current={overdueOnly ? "page" : undefined}
          className={`flex h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold ${overdueOnly ? "bg-ink text-ivory" : "border border-line bg-white text-body"}`}
        >
          Waiting over a day <span className={overdueOnly ? "text-champagne-light" : "text-muted"}>{overdueCount}</span>
        </Link>
      </nav>

      {shown.length === 0 ? (
        <EmptyState
          title={overdueOnly ? "Nobody is waiting" : "No enquiries yet"}
          text={overdueOnly ? "Every enquiry from the last few days has had a reply." : "Enquiries from buyers appear here as they come in."}
        />
      ) : (
        <ul className="flex max-w-[980px] flex-col gap-3.5">
          {shown.map((enquiry) => {
            const late = isOverdue(enquiry, now);
            const status = late ? { label: "Waiting over a day", className: "bg-[#f6e9e4] text-[#8a2e12]" } : enquiryStatus[enquiry.status];
            return (
              <li key={enquiry.id} className="panel flex flex-col gap-3 p-5 max-sm:p-4">
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#f3eadb] text-sm font-bold text-bronze">
                    {initials(enquiry.name)}
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <p className="text-[15px] font-semibold">{enquiry.name}</p>
                    <p className="truncate text-[13px] text-muted">
                      {enquiry.email}
                      {enquiry.phone && ` · ${enquiry.phone}`}
                    </p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${status.className}`}>{status.label}</span>
                </div>
                <div className="flex flex-col gap-1.5 rounded-xl bg-ivory px-4 py-3">
                  {enquiry.listing ? (
                    <Link href={`/properties/${enquiry.listing.id}`} className="text-xs font-bold text-bronze hover:underline">
                      {enquiry.listing.title} · {enquiry.listing.city}
                    </Link>
                  ) : (
                    <p className="text-xs font-bold text-muted">This home is no longer listed</p>
                  )}
                  <p className="line-clamp-3 text-sm leading-relaxed text-body">{enquiry.message}</p>
                </div>
                <p className="text-xs text-muted">
                  {timeAgo(enquiry.created_at, now)}
                  {enquiry.listing?.agent && ` · Agent: ${enquiry.listing.agent.name}, ${enquiry.listing.agent.agency}`}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
