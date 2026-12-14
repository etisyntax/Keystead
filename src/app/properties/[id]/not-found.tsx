import Link from "next/link";

/*
  Shown when a property id does not exist (or the listing was removed).
  Next.js also adds a noindex tag so search engines skip it.
*/
export default function PropertyNotFound() {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-[620px] flex-col items-center justify-center gap-6 px-6 text-center">
      <p className="eyebrow text-bronze">Not found</p>
      <h1 className="font-serif text-[56px] leading-none font-medium">This home is no longer listed</h1>
      <p className="leading-relaxed text-body">It may have been sold, rented or taken down by the agent.</p>
      <Link href="/properties" className="rounded-full bg-ink px-7 py-4 text-sm font-semibold text-ivory">
        Browse all homes
      </Link>
    </main>
  );
}
