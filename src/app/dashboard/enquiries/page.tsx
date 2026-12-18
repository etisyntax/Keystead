import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/account/empty-state";
import { EnquiryActions } from "@/components/agent/enquiry-actions";
import { getAgentEnquiries } from "@/lib/agent-data";
import { requireAgent } from "@/lib/supabase/roles";

export const metadata: Metadata = { title: "Enquiries" };

/* The agent's inbox: every enquiry on their homes, newest first. */
export default async function AgentEnquiriesPage() {
  const { agent } = await requireAgent();
  const enquiries = await getAgentEnquiries(agent.id);

  if (enquiries.length === 0) {
    return (
      <EmptyState
        title="No enquiries yet"
        text="When a buyer books a viewing on one of your homes, it lands here. Reply on WhatsApp in one tap."
      />
    );
  }

  const unread = enquiries.filter((enquiry) => enquiry.status === "new").length;

  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-body">
        {enquiries.length} {enquiries.length === 1 ? "enquiry" : "enquiries"}
        {unread > 0 && ` · ${unread} new`}
      </p>
      <ul className="flex max-w-[980px] flex-col gap-3.5">
        {enquiries.map((enquiry) => (
          <li key={enquiry.id} className="panel flex flex-col gap-4 p-6 max-sm:p-4">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#f3eadb] text-sm font-bold text-bronze">
                {enquiry.name
                  .split(" ")
                  .slice(0, 2)
                  .map((part) => part[0]?.toUpperCase())
                  .join("")}
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <p className="flex flex-wrap items-center gap-2 text-[15px] font-semibold">
                  {enquiry.name}
                  {enquiry.status === "new" && (
                    <span className="rounded-full bg-champagne px-2 py-0.5 text-[11px] font-bold text-ink">New</span>
                  )}
                </p>
                <p className="truncate text-[13px] text-muted">
                  {enquiry.email}
                  {enquiry.phone && ` · ${enquiry.phone}`}
                </p>
              </div>
              <p className="shrink-0 text-xs text-muted">
                {new Date(enquiry.createdAt).toLocaleString("en-NG", {
                  day: "numeric",
                  month: "short",
                  hour: "numeric",
                  minute: "2-digit",
                  timeZone: "Africa/Lagos",
                })}
              </p>
            </div>
            <div className="flex flex-col gap-1.5 rounded-xl bg-ivory px-4 py-3.5">
              <Link href={`/properties/${enquiry.listing.id}`} className="text-xs font-bold text-bronze hover:underline">
                {enquiry.listing.title} · {enquiry.listing.area}, {enquiry.listing.city}
              </Link>
              <p className="text-sm leading-relaxed whitespace-pre-line text-body">{enquiry.message}</p>
            </div>
            <EnquiryActions
              id={enquiry.id}
              status={enquiry.status}
              name={enquiry.name}
              email={enquiry.email}
              phone={enquiry.phone}
              listingTitle={enquiry.listing.title}
              agentName={agent.name}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
