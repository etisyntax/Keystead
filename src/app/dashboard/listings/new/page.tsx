import type { Metadata } from "next";
import { createListing } from "@/app/dashboard/actions";
import { ListingForm } from "@/components/agent/listing-form";

export const metadata: Metadata = { title: "Add a listing" };

/* Step 1 of 2: the details. Photos come next, on the listing's edit page. */
export default function NewListingPage() {
  return (
    <div className="flex max-w-[860px] flex-col gap-6">
      <div className="flex flex-col gap-2">
        <p className="text-sm font-semibold text-bronze">Step 1 of 2 · Details</p>
        <h1 className="font-serif text-[clamp(34px,4vw,44px)] leading-none font-medium">Add a listing</h1>
        <p className="text-sm text-body">It saves as a draft. Next you&apos;ll add photos, then send it for approval.</p>
      </div>
      <div className="panel p-7 max-sm:p-5">
        <ListingForm action={createListing} submitLabel="Save and add photos" pendingLabel="Saving…" />
      </div>
    </div>
  );
}
