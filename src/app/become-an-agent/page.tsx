import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getCurrentProfile } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "For agents",
  description: "Keystead agents join by invitation, so buyers can trust every listing.",
};

/* Where "For agents" leads. Agents are invited by Keystead; invited agents start here. */
export default function ForAgentsPage() {
  return (
    <>
      <div className="bg-ink pb-2">
        <SiteHeader />
      </div>
      <div className="bg-ink pb-28 text-ivory">
        <div className="mx-auto flex max-w-[1360px] flex-col gap-6 px-10 pt-14 max-sm:px-5">
          <p className="eyebrow text-champagne">For agents and developers</p>
          <h1 className="max-w-[880px] font-serif text-[clamp(44px,6vw,88px)] leading-[0.95] font-medium">
            Keystead agents join by invitation.
          </h1>
          <p className="max-w-[560px] text-lg leading-relaxed text-night-text">
            We work with a small group of agents we know and trust. That is why buyers can rely on what they find here.
          </p>
        </div>
      </div>
      <main className="mx-auto -mt-16 min-h-[40vh] max-w-[1360px] px-10 pb-28 max-sm:px-5">
        <div className="flex flex-wrap gap-12">
          <div className="min-w-0 flex-[3_1_560px] self-start rounded-3xl bg-white p-10 shadow-[0_24px_60px_rgba(14,19,17,0.1)] max-sm:p-6">
            <Suspense fallback={<div className="h-[220px]" aria-hidden="true" />}>
              <InvitedPanel />
            </Suspense>
          </div>
          <ol className="flex flex-[2_1_300px] flex-col self-start pt-24 max-lg:pt-0">
            {[
              ["You're invited", "Our team adds your email to Keystead."],
              ["Create your account", "Sign up with that same email. Your agent dashboard opens straight away."],
              ["List and reply", "Add homes with photos, then answer enquiries from one inbox or on WhatsApp."],
            ].map(([title, text], index) => (
              <li key={title} className="grid grid-cols-[48px_minmax(0,1fr)] border-t border-line py-6 last:border-b">
                <span className="font-serif text-2xl text-bronze">{["i.", "ii.", "iii."][index]}</span>
                <div>
                  <p className="mb-1 font-semibold">{title}</p>
                  <p className="text-[15px] leading-relaxed text-body">{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

async function InvitedPanel() {
  const profile = await getCurrentProfile();
  if (profile?.role === "agent") redirect("/dashboard");
  if (profile?.role === "admin") redirect("/admin");

  if (profile) {
    return (
      <div className="flex flex-col gap-4">
        <h2 className="font-serif text-[36px] leading-none font-medium">This account isn&apos;t an agent yet</h2>
        <p className="max-w-[480px] leading-relaxed text-body">
          If Keystead invited you with a different email, sign out and create an account with that email. If you were invited
          with this one, your dashboard opens as soon as our team adds you.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-start gap-5">
      <h2 className="font-serif text-[36px] leading-none font-medium">Been invited?</h2>
      <p className="max-w-[460px] leading-relaxed text-body">
        Create your account with the email we invited, and you&apos;ll go straight to your agent dashboard.
      </p>
      <div className="flex flex-wrap gap-3">
        <Link href="/sign-up" className="rounded-full bg-ink px-7 py-4 text-sm font-semibold text-ivory">
          Create your account
        </Link>
        <Link href="/sign-in" className="rounded-full border border-ink-soft px-7 py-4 text-sm font-semibold">
          Sign in
        </Link>
      </div>
    </div>
  );
}
