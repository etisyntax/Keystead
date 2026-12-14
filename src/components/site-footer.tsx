import Link from "next/link";

const footerLinks = [
  ["Buy", "/properties?mode=buy"],
  ["Rent", "/properties?mode=rent"],
  ["Agents", "/agents"],
  ["About", "/about"],
  ["Contact", "/contact"],
  ["Privacy", "/privacy"],
] as const;

/* Dark footer with the oversized wordmark, shared by every page. */
export function SiteFooter() {
  return (
    <footer className="bg-ink text-ivory">
      <div className="mx-auto max-w-[1360px] px-10 pt-16 pb-10 max-sm:px-5">
        <p
          aria-hidden="true"
          className="font-serif text-[clamp(80px,17vw,250px)] leading-[0.85] font-medium tracking-[-0.03em] text-[#1e2723]"
        >
          Keystead
        </p>
        <div className="mt-6 flex flex-wrap justify-between gap-6 border-t border-night-line pt-8 text-sm text-night-text">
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
