import type { Metadata } from "next";
import Link from "next/link";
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
      <div className="flex max-w-[560px] flex-col gap-4 py-6">
        <h2 className="font-serif text-[40px] leading-none font-medium">No enquiries yet</h2>
        <p className="leading-relaxed text-body">
          When a buyer books a viewing on one of your homes, it lands here. Reply on WhatsApp in one tap.
        </p>
      </div>
    );
  }

  const unread = enquiries.filter((enquiry) => enquiry.status === "new").length;

  return (
    <div className="flex flex-col gap-8">
      <p className="text-body">
        {enquiries.length} {enquiries.length === 1 ? "enquiry" : "enquiries"}
        {unread > 0 && ` · ${unread} new`}
      </p>
      <ul className="flex max-w-[980px] flex-col">
        {enquiries.map((enquiry) => (
          <li key={enquiry.id} className="flex flex-col gap-5 border-b border-line py-8 first:pt-0">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex flex-col gap-1">
                <p className="font-serif text-[28px] leading-tight font-medium">{enquiry.name}</p>
                <p className="text-sm text-muted">
                  {enquiry.email}
                  {enquiry.phone && ` · ${enquiry.phone}`}
                </p>
              </div>
              <p className="text-sm text-muted">
                {new Date(enquiry.createdAt).toLocaleString("en-NG", {
                  day: "numeric",
                  month: "short",
                  hour: "numeric",
                  minute: "2-digit",
                })}
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <Link href={`/properties/${enquiry.listing.id}`} className="eyebrow text-[11px] text-bronze hover:underline">
                {enquiry.listing.title} · {enquiry.listing.area}, {enquiry.listing.city}
              </Link>
              <p className="max-w-[720px] leading-relaxed whitespace-pre-line text-body">{enquiry.message}</p>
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
