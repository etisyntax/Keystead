import { Suspense } from "react";
import { AdminTabs } from "@/components/admin/admin-tabs";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { requireAdmin } from "@/lib/supabase/roles";

/* Frame for admin pages. Admins only. */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <>
      <div className="bg-ink pb-2">
        <SiteHeader />
      </div>
      <Suspense fallback={<div className="h-[230px] bg-ink" aria-hidden="true" />}>
        <AdminHero />
      </Suspense>
      {/* The tabs read the current address, so they wait inside Suspense on dynamic pages. */}
      <Suspense fallback={<div className="h-[61px] border-b border-line" aria-hidden="true" />}>
        <AdminTabs />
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

async function AdminHero() {
  await requireAdmin();
  return (
    <div className="bg-ink pb-14 text-ivory">
      <div className="mx-auto flex max-w-[1360px] flex-col gap-4 px-10 pt-14 max-sm:px-5">
        <p className="eyebrow text-champagne">Keystead admin</p>
        <h1 className="font-serif text-[clamp(44px,5.5vw,80px)] leading-[0.95] font-medium">Keep the standard.</h1>
      </div>
    </div>
  );
}
