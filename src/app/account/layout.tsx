import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AccountTabs } from "@/components/account/account-tabs";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { signOut } from "@/app/auth/actions";
import { getCurrentProfile } from "@/lib/supabase/server";

/*
  Shared frame for every account page: dark header with the greeting,
  then tabs. Each tab is its own page, so nothing feels crowded.
*/
export default function AccountLayout({ children }: LayoutProps<"/account">) {
  return (
    <>
      <div className="bg-ink pb-2">
        <SiteHeader current="My account" />
      </div>
      <Suspense fallback={<div className="h-[230px] bg-ink" aria-hidden="true" />}>
        <AccountHero />
      </Suspense>
      {/* The tabs read the current address, so they wait inside Suspense on dynamic pages. */}
      <Suspense fallback={<div className="h-[61px] border-b border-line" aria-hidden="true" />}>
        <AccountTabs />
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

async function AccountHero() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/sign-in?next=/account");

  const firstName = profile.fullName.split(" ")[0] || "there";

  return (
    <div className="bg-ink pb-14 text-ivory">
      <div className="mx-auto flex max-w-[1360px] flex-wrap items-end justify-between gap-6 px-10 pt-14 max-sm:px-5">
        <div className="flex flex-col gap-4">
          <p className="eyebrow text-champagne">Your account</p>
          <h1 className="font-serif text-[clamp(44px,5.5vw,80px)] leading-[0.95] font-medium">Hello, {firstName}.</h1>
        </div>
        <form action={signOut}>
          <button type="submit" className="rounded-full border border-white/35 px-6 py-3 text-sm font-semibold hover:bg-white/10">
            Sign out
          </button>
        </form>
      </div>
    </div>
  );
}
