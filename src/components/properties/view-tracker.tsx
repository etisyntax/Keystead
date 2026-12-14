"use client";

import { useEffect } from "react";
import { rememberViewed } from "@/lib/recently-viewed";
import { getBrowserSupabase } from "@/lib/supabase/browser";

const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);

/*
  Drop onto a property page. Renders nothing; it
  1. adds the home to "Recently viewed" on this device, and
  2. counts one view for the agent's stats, once per browser session,
     so refreshing the page doesn't inflate the number.
*/
export function ViewTracker({ listingId }: { listingId: string }) {
  useEffect(() => {
    rememberViewed(listingId);
    if (!configured) return;

    const key = `keystead:viewed:${listingId}`;
    try {
      if (window.sessionStorage.getItem(key)) return;
      window.sessionStorage.setItem(key, "1");
    } catch {
      // Storage blocked: still count, just without the per-session check.
    }
    getBrowserSupabase().rpc("record_listing_view", { listing_id: listingId }).then(() => undefined);
  }, [listingId]);

  return null;
}
