import Link from "next/link";

const footerLinks = [
  ["Buy", "/properties?mode=buy"],
  ["Rent", "/properties?mode=rent"],
  ["Agents", "/agents"],
  ["About", "/about"],
  ["Contact", "/contact"],
  ["Privacy", "/privacy"],
] as const;

/* Slim dark footer shared by every page. */
export function SiteFooter() {
  return (
    <footer className="bg-ink text-ivory">
      <div className="mx-auto max-w-[1360px] border-t border-night-line px-10 py-10 max-sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-6 text-sm text-night-text">
          <span>© 2026 Keystead · Lagos · Abuja · Port Harcourt</span>
          <nav aria-label="Footer" className="flex flex-wrap gap-7">
            {footerLinks.map(([label, href]) => (
              <Link key={label} href={href} className="hover:text-champagne-light">
                {label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}
