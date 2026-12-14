import type { Metadata } from "next";
import { RecentlyViewed } from "@/components/account/recently-viewed";

export const metadata: Metadata = { title: "Recently viewed" };

/* Account tab: homes opened recently on this device. */
export default function RecentlyViewedPage() {
  return <RecentlyViewed showClear />;
}
