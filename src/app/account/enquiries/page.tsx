import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { EmptyState } from "@/components/account/empty-state";
import { createServerSupabase, getCurrentUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Your enquiries" };

type EnquiryRow = {
  id: string;
  message: string;
  status: "new" | "replied" | "viewing_booked" | "closed";
  created_at: string;
  listing: { id: string; title: string; area: string; city: string } | null;
};

const statusStyle = {
  new: { label: "Sent", className: "bg-white text-body" },
  replied: { label: "Agent replied", className: "bg-[#e8efe9] text-[#24543a]" },
  viewing_booked: { label: "Viewing booked", className: "bg-ink text-ivory" },
  closed: { label: "Closed", className: "bg-sand/60 text-muted" },
} as const;

/* Account tab 2: every enquiry you sent while signed in. */
export default async function EnquiriesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in?next=/account/enquiries");

  const supabase = await createServerSupabase();
  const { data } = await supabase
    .from("enquiries")
    .select("id, message, status, created_at, listing:listings (id, title, area, city)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  const enquiries = (data ?? []) as unknown as EnquiryRow[];

  if (enquiries.length === 0) {
    return (
      <EmptyState
        title="No enquiries yet"
        text="When you book a viewing while signed in, it shows up here so you can keep track of every home."
        cta="Find a home"
      />
    );
  }

  return (
    <ul className="flex max-w-[900px] flex-col">
      {enquiries.map((enquiry) => {
        const status = statusStyle[enquiry.status];
        return (
          <li key={enquiry.id} className="flex flex-col gap-3 border-b border-line py-8 first:pt-0">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex flex-col gap-2">
                {enquiry.listing && (
                  <p className="eyebrow text-[11px] text-bronze">
                    {enquiry.listing.area}, {enquiry.listing.city}
                  </p>
                )}
                {enquiry.listing ? (
                  <Link href={`/properties/${enquiry.listing.id}`} className="font-serif text-[30px] leading-tight font-medium hover:text-bronze">
                    {enquiry.listing.title}
                  </Link>
                ) : (
                  <p className="font-serif text-[30px] leading-tight font-medium text-muted">This home is no longer listed</p>
                )}
              </div>
              <span className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${status.className}`}>{status.label}</span>
            </div>
            <p className="max-w-[680px] leading-relaxed text-body">{enquiry.message}</p>
            <p className="text-sm text-muted">
              Sent{" "}
              {new Date(enquiry.created_at).toLocaleDateString("en-NG", { day: "numeric", month: "long", year: "numeric" })}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
