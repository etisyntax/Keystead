"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { getBrowserSupabase } from "@/lib/supabase/browser";

/* Removes a saved search. Locked while deleting so a double tap does nothing extra. */
export function DeleteSearchButton({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);
  const busy = useRef(false);

  async function remove() {
    if (busy.current) return;
    busy.current = true;
    setDeleting(true);
    const { error } = await getBrowserSupabase().from("saved_searches").delete().eq("id", id);
    if (!error) router.refresh();
    busy.current = false;
    setDeleting(false);
  }

  return (
    <button
      type="button"
      onClick={remove}
      disabled={deleting}
      aria-label={`Delete saved search: ${name}`}
      className="rounded-full px-4 py-2.5 text-sm font-semibold text-muted hover:bg-white hover:text-ink disabled:opacity-60"
    >
      {deleting ? "Removing…" : "Remove"}
    </button>
  );
}
