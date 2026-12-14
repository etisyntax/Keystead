"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { href: "/dashboard", label: "Overview", exact: true },
  { href: "/dashboard/listings", label: "My listings", exact: false },
  { href: "/dashboard/enquiries", label: "Enquiries", exact: false },
];

/* Underlined tabs for the agent dashboard. "My listings" stays active on edit pages too. */
export function DashboardTabs() {
  const pathname = usePathname();

  return (
    <nav aria-label="Dashboard" className="border-b border-line">
      <div className="mx-auto flex max-w-[1360px] gap-10 overflow-x-auto px-10 max-sm:gap-7 max-sm:px-5">
        {tabs.map((tab) => {
          const active = tab.exact ? pathname === tab.href : pathname.startsWith(tab.href);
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
