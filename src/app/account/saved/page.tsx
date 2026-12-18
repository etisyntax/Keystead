import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { EmptyState } from "@/components/account/empty-state";
import { ListingCard } from "@/components/listing-card";
import { LISTING_COLUMNS, type ListingRow, toListing } from "@/lib/data";
import { createServerSupabase, getCurrentUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Saved homes" };

/* Account tab 1: the homes you saved with the heart button. */
export default async function SavedHomesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in?next=/account/saved");

  const supabase = await createServerSupabase();
  const { data } = await supabase
    .from("saved_listings")
    .select(`created_at, listing:listings (${LISTING_COLUMNS})`)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const saved = ((data ?? []) as unknown as { listing: ListingRow | null }[])
    .map((row) => row.listing)
    .filter((row): row is ListingRow => row !== null)
    .map(toListing);

  if (saved.length === 0) {
    return (
      <EmptyState
        title="No saved homes yet"
        text="Tap the heart on any home and it will be waiting for you here."
        cta="Browse homes"
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-body">
        {saved.length} saved {saved.length === 1 ? "home" : "homes"}
      </p>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,340px),1fr))] gap-x-7 gap-y-12">
        {saved.map((listing) => (
          <ListingCard key={listing.id} listing={listing} />
        ))}
      </div>
    </div>
  );
}
