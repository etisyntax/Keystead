import Link from "next/link";
import { Suspense } from "react";
import { DashboardTabs } from "@/components/agent/dashboard-tabs";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { requireAgent } from "@/lib/supabase/roles";

/* Frame for every agent page: greeting, agency, tabs. Agents only. */
export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <>
      <div className="bg-ink pb-2">
        <SiteHeader current="Dashboard" />
      </div>
      <Suspense fallback={<div className="h-[230px] bg-ink" aria-hidden="true" />}>
        <DashboardHero />
      </Suspense>
      {/* The tabs read the current address, so they wait inside Suspense on dynamic pages. */}
      <Suspense fallback={<div className="h-[61px] border-b border-line" aria-hidden="true" />}>
        <DashboardTabs />
      </Suspense>
      <main className="mx-auto min-h-[60vh] max-w-[1360px] px-10 pt-14 pb-28 max-sm:px-5">
        <Suspense fallback={<div className="h-64 animate-pulse rounded-3xl bg-sand/50" aria-hidden="true" />}>
          {children}
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}

async function DashboardHero() {
  const { agent } = await requireAgent();

  return (
    <div className="bg-ink pb-14 text-ivory">
      <div className="mx-auto flex max-w-[1360px] flex-wrap items-end justify-between gap-6 px-10 pt-14 max-sm:px-5">
        <div className="flex flex-col gap-4">
          <p className="eyebrow text-champagne">{agent.agency} · Verified agent</p>
          <h1 className="font-serif text-[clamp(44px,5.5vw,80px)] leading-[0.95] font-medium">
            Welcome, {agent.name.split(" ")[0]}.
          </h1>
        </div>
        <Link
          href="/dashboard/listings/new"
          className="rounded-full bg-champagne px-6 py-3.5 text-sm font-semibold text-ink hover:bg-champagne-light"
        >
          Add a listing
        </Link>
      </div>
    </div>
  );
}
