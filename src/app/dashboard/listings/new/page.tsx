import type { Metadata } from "next";
import { createListing } from "@/app/dashboard/actions";
import { ListingForm } from "@/components/agent/listing-form";

export const metadata: Metadata = { title: "Add a listing" };

/* Step 1 of 2: the details. Photos come next, on the listing's edit page. */
export default function NewListingPage() {
  return (
    <div className="flex max-w-[860px] flex-col gap-10">
      <div className="flex flex-col gap-3">
        <p className="eyebrow text-bronze">Step 1 of 2 · Details</p>
        <h2 className="font-serif text-[44px] leading-none font-medium">Add a listing</h2>
        <p className="text-body">It saves as a draft. Next you&apos;ll add photos, then send it for approval.</p>
      </div>
      <div className="rounded-3xl bg-white p-8 shadow-[0_24px_60px_rgba(14,19,17,0.06)] max-sm:p-5">
        <ListingForm action={createListing} submitLabel="Save and add photos" pendingLabel="Saving…" />
      </div>
    </div>
  );
}
