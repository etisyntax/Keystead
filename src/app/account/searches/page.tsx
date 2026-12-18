import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { EmptyState } from "@/components/account/empty-state";
import { loadSavedSearches, SavedSearchRow } from "@/components/account/saved-searches";
import { getCurrentUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Saved searches" };

/* Account tab: saved searches. */
export default async function SavedSearchesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in?next=/account/searches");

  const searches = await loadSavedSearches(user.id);

  if (searches.length === 0) {
    return (
      <EmptyState
        title="No saved searches yet"
        text="Filter homes the way you like, then tap “Save this search”. We'll show you how many new homes match each time you come back."
        cta="Start a search"
      />
    );
  }

  return (
    <ul className="panel flex max-w-[900px] flex-col px-6 max-sm:px-4">
      {searches.map((search) => (
        <SavedSearchRow key={search.id} search={search} />
      ))}
    </ul>
  );
}
