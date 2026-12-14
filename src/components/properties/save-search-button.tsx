"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { getBrowserSupabase } from "@/lib/supabase/browser";

type Status = "idle" | "saving" | "saved" | "error";

/*
  "Save this search" on the listings page.
  Stores the current filters so the account page can show how many
  new homes match later. Signed out: goes to sign in and comes back.
  A ref lock stops a double tap from saving twice; the database's
  unique (user, query) rule is a second safety net.
*/
export function SaveSearchButton({ query, name }: { query: string; name: string }) {
  const { user, role } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<Status>("idle");
  const busy = useRef(false);

  // Already saved this exact search? Show it as saved.
  useEffect(() => {
    if (!user || !query) return;
    getBrowserSupabase()
      .from("saved_searches")
      .select("id")
      .eq("user_id", user.id)
      .eq("query", query)
      .maybeSingle()
      .then(({ data }) => setStatus(data ? "saved" : "idle"));
  }, [user, query]);

  // Only buyers save searches, and only when there's something to save.
  if (!query || role === "agent" || role === "admin") return null;

  async function save() {
    if (!user) {
      const here = `${pathname}?${searchParams.toString()}`;
      router.push(`/sign-in?next=${encodeURIComponent(here)}`);
      return;
    }
    if (busy.current) return;
    busy.current = true;
    setStatus("saving");

    const { error } = await getBrowserSupabase()
      .from("saved_searches")
      .upsert({ user_id: user.id, name, query }, { onConflict: "user_id,query", ignoreDuplicates: true });

    setStatus(error ? "error" : "saved");
    busy.current = false;
  }

  if (status === "saved") {
    return (
      <Link
        href="/account/searches"
        className="inline-flex items-center gap-2 rounded-full border border-white/30 px-5 py-3 text-sm font-semibold text-ivory hover:bg-white/10"
      >
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#e9d3a6" strokeWidth="2">
          <path d="M5 12l5 5 9-10" />
        </svg>
        Search saved
      </Link>
    );
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <button
        type="button"
        onClick={save}
        disabled={status === "saving"}
        aria-disabled={status === "saving"}
        className="inline-flex items-center gap-2 rounded-full bg-champagne px-5 py-3 text-sm font-semibold text-ink hover:bg-champagne-light disabled:cursor-wait disabled:opacity-70"
      >
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M6 4h12v17l-6-4-6 4z" />
        </svg>
        {status === "saving" ? "Saving…" : "Save this search"}
      </button>
      {status === "error" && <p className="text-sm text-[#f3b9a6]">Couldn&apos;t save the search. Please try again.</p>}
    </div>
  );
}
