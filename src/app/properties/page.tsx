import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Properties" };

/*
  Placeholder so the homepage search lands somewhere real.
  The listings grid and filters are built here once Supabase is connected.

  The static shell prerenders; only the part that reads the search params
  waits, inside Suspense (Next.js 16 requires this for request data).
*/
export default function PropertiesPage({ searchParams }: PageProps<"/properties">) {
  return (
    <main className="mx-auto flex min-h-screen max-w-[720px] flex-col justify-center gap-6 px-6">
      <p className="eyebrow text-bronze">Coming next</p>
      <h1 className="font-serif text-6xl leading-none font-medium">Search results</h1>
      <p className="text-body">This page will list homes matching your search once the database is connected.</p>
      <Suspense fallback={null}>
        <ActiveFilters searchParams={searchParams} />
      </Suspense>
      <Link href="/" className="self-start border-b border-ink-soft pb-1 text-sm font-semibold">
        Back to homepage
      </Link>
    </main>
  );
}

async function ActiveFilters({ searchParams }: Pick<PageProps<"/properties">, "searchParams">) {
  const params = await searchParams;
  const filters = Object.entries(params).filter(([, value]) => value);
  if (filters.length === 0) return null;

  return (
    <ul className="flex flex-wrap gap-2">
      {filters.map(([key, value]) => (
        <li key={key} className="rounded-full border border-line px-4 py-2 text-sm">
          {key}: {String(value)}
        </li>
      ))}
    </ul>
  );
}
