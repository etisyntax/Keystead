import Link from "next/link";
import { DeleteSearchButton } from "@/components/account/delete-search-button";
import { countMatches } from "@/lib/data";
import { parseFilters } from "@/lib/filters";
import { createServerSupabase } from "@/lib/supabase/server";

export type SavedSearch = { id: string; name: string; query: string; last_seen_at: string; created_at: string };

/* Each saved search with how many homes match, and how many are new since you last opened it. */
export async function loadSavedSearches(userId: string, limit?: number) {
  const supabase = await createServerSupabase();
  let request = supabase
    .from("saved_searches")
    .select("id, name, query, last_seen_at, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (limit) request = request.limit(limit);

  const { data } = await request;
  const searches = (data ?? []) as SavedSearch[];

  return Promise.all(
    searches.map(async (search) => {
      const filters = parseFilters(Object.fromEntries(new URLSearchParams(search.query)));
      return { ...search, ...(await countMatches(filters, search.last_seen_at)) };
    }),
  );
}

export function SavedSearchRow({ search }: { search: SavedSearch & { total: number; fresh: number } }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-4 border-t border-[#efe9de] py-5 first:border-t-0">
      <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-1.5">
        <Link href={`/account/searches/${search.id}`} className="text-[15px] font-semibold hover:text-bronze">
          {search.name}
        </Link>
        <p className="flex flex-wrap items-center gap-3 text-sm text-muted">
          <span>
            {search.total} {search.total === 1 ? "home matches" : "homes match"}
          </span>
          {search.fresh > 0 && (
            <span className="rounded-full bg-champagne px-2.5 py-0.5 text-[11px] font-bold text-ink">{search.fresh} new</span>
          )}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <DeleteSearchButton id={search.id} name={search.name} />
        <Link
          href={`/account/searches/${search.id}`}
          className="rounded-xl bg-ink px-4 py-2.5 text-sm font-bold text-ivory hover:bg-ink-soft"
        >
          View homes
        </Link>
      </div>
    </li>
  );
}
