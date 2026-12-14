"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { navByRole } from "@/lib/sample-data";

type SiteHeaderProps = {
  /** Label of the nav item for the current page, e.g. "Buy" or "My account". */
  current?: string;
};

/*
  Glass menu bar that sits on top of the hero photo.
  Each kind of person sees their own menu (see navByRole):
  visitors, buyers, agents and admins.
  Below 1180px the links fold into a menu button on the far right.
*/
export function SiteHeader({ current }: SiteHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { role, ready } = useAuth();
  const nav = navByRole[role];

  // Close the mobile menu with the Escape key.
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  // Hidden until we know who is signed in, so the wrong menu never flashes.
  const fade = `transition-opacity ${ready ? "opacity-100" : "opacity-0"}`;
  const isCurrent = (label: string) => (label === current ? "page" : undefined);

  return (
    <header className="relative z-20 px-5 pt-5 text-white">
      <div className="glass grid h-[72px] grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-4 rounded-[20px] pr-2.5 pl-6">
        <Link
          href="/"
          aria-label="Keystead home"
          className="justify-self-start font-serif text-[32px] leading-none font-medium tracking-[0.04em]"
        >
          Keystead
        </Link>

        <nav aria-label="Main" className={`hidden gap-9 text-sm font-medium min-[1180px]:flex ${fade}`}>
          {nav.links.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              aria-current={isCurrent(item.label)}
              className={
                item.label === current
                  ? "border-b-[1.5px] border-champagne-light py-2"
                  : "py-2 text-white/85 transition-colors hover:text-champagne-light"
              }
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className={`col-start-3 flex items-center gap-1.5 justify-self-end text-sm font-semibold ${fade}`}>
          {nav.secondary && (
            <Link
              href={nav.secondary.href}
              aria-current={isCurrent(nav.secondary.label)}
              className="hidden px-4 py-3.5 hover:text-champagne-light min-[560px]:block"
            >
              {nav.secondary.label}
            </Link>
          )}
          <Link
            href={nav.primary.href}
            aria-current={isCurrent(nav.primary.label)}
            className="hidden rounded-[14px] bg-champagne px-5 py-3.5 text-ink transition-colors hover:bg-champagne-light min-[560px]:block"
          >
            {nav.primary.label}
          </Link>
          <button
            type="button"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((open) => !open)}
            className="flex size-12 items-center justify-center rounded-[14px] border border-white/30 bg-white/10 min-[1180px]:hidden"
          >
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              {menuOpen ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 8h16M4 16h16" />}
            </svg>
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          id="mobile-menu"
          aria-label="Mobile"
          className="absolute top-[100px] right-5 left-5 flex flex-col rounded-[20px] border border-white/20 bg-ink/75 p-2.5 backdrop-blur-[22px] min-[1180px]:hidden"
        >
          {[{ label: "Home", href: "/" }, ...nav.links].map((item, index) => (
            <Link
              key={item.label}
              href={item.href}
              onClick={() => setMenuOpen(false)}
              aria-current={isCurrent(item.label)}
              className={`px-4 py-3.5 font-serif text-[28px] font-medium ${index > 0 ? "border-t border-white/10" : ""} ${
                item.label === current ? "text-champagne-light" : ""
              }`}
            >
              {item.label}
            </Link>
          ))}
          <div className="flex flex-wrap gap-2 px-1.5 pt-3 pb-1.5">
            {nav.secondary && (
              <Link
                href={nav.secondary.href}
                onClick={() => setMenuOpen(false)}
                className="flex-1 basis-[140px] rounded-[14px] border border-white/35 p-4 text-center text-sm font-semibold"
              >
                {nav.secondary.label}
              </Link>
            )}
            <Link
              href={nav.primary.href}
              onClick={() => setMenuOpen(false)}
              className="flex-1 basis-[140px] rounded-[14px] bg-champagne p-4 text-center text-sm font-semibold text-ink"
            >
              {nav.primary.label}
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
