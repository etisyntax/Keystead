"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { href: "/admin", label: "Agent applications" },
  { href: "/admin/listings", label: "Listing reviews" },
];

/* Tabs for the admin area. */
export function AdminTabs() {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin" className="border-b border-line">
      <div className="mx-auto flex max-w-[1360px] gap-10 overflow-x-auto px-10 max-sm:gap-7 max-sm:px-5">
        {tabs.map((tab) => (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={pathname === tab.href ? "page" : undefined}
            className={`shrink-0 border-b-2 py-5 text-sm font-semibold transition-colors ${
              pathname === tab.href ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink"
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
