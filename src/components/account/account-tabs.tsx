"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { href: "/account", label: "Overview" },
  { href: "/account/saved", label: "Saved homes" },
  { href: "/account/enquiries", label: "Enquiries" },
  { href: "/account/searches", label: "Saved searches" },
  { href: "/account/recent", label: "Recently viewed" },
  { href: "/account/settings", label: "Settings" },
];

/* Underlined tabs under the account header. Each tab is its own page; scrolls sideways on phones. */
export function AccountTabs() {
  const pathname = usePathname();

  return (
    <nav aria-label="Account" className="border-b border-line">
      <div className="mx-auto flex max-w-[1360px] gap-10 overflow-x-auto px-10 max-sm:gap-7 max-sm:px-5">
        {tabs.map((tab) => {
          const active = pathname === tab.href;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={`shrink-0 border-b-2 py-5 text-sm font-semibold transition-colors ${
                active ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink"
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
