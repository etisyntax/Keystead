import { Suspense } from "react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { AuthForm } from "./auth-form";

/*
  Layout for sign in and sign up: the dark header band continues into the
  page, and the form sits on an ivory card that overlaps it.
*/
export function AuthPage({ mode }: { mode: "sign-in" | "sign-up" }) {
  return (
    <>
      <div className="bg-ink pb-40">
        <SiteHeader />
      </div>
      <main className="mx-auto -mt-28 min-h-[70vh] max-w-[480px] px-5 pb-28">
        <div className="rounded-3xl bg-white p-8 shadow-[0_24px_60px_rgba(14,19,17,0.12)] max-sm:p-6">
          {/* useSearchParams in the form needs a Suspense boundary in Next.js 16 */}
          <Suspense fallback={<div className="h-[420px]" />}>
            <AuthForm mode={mode} />
          </Suspense>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
