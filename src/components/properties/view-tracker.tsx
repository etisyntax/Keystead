"use client";

import { useEffect } from "react";
import { rememberViewed } from "@/lib/recently-viewed";

/* Drop onto a property page to add it to "Recently viewed". Renders nothing. */
export function ViewTracker({ listingId }: { listingId: string }) {
  useEffect(() => {
    rememberViewed(listingId);
  }, [listingId]);
  return null;
}
