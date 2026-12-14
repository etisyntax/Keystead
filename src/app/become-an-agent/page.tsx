import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ApplyForm } from "@/components/agent/apply-form";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { createServerSupabase, getCurrentProfile } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "List your properties on Keystead",
  description: "Apply to become a verified Keystead agent and list homes across Nigeria.",
};

/* Where "List a property" leads: the pitch, then the application or its status. */
export default function BecomeAnAgentPage() {
  return (
    <>
      <div className="bg-ink pb-2">
        <SiteHeader />
      </div>
      <div className="bg-ink pb-28 text-ivory">
        <div className="mx-auto flex max-w-[1360px] flex-col gap-6 px-10 pt-14 max-sm:px-5">
          <p className="eyebrow text-champagne">For agents and developers</p>
          <h1 className="max-w-[880px] font-serif text-[clamp(44px,6vw,88px)] leading-[0.95] font-medium">
            List with Keystead, as a verified agent.
          </h1>
          <p className="max-w-[560px] text-lg leading-relaxed text-night-text">
            Every agent is checked before their first listing goes live. That is why buyers trust what they find here.
          </p>
        </div>
      </div>
      <main className="mx-auto -mt-16 min-h-[50vh] max-w-[1360px] px-10 pb-28 max-sm:px-5">
        <div className="flex flex-wrap gap-12">
          <div className="min-w-0 flex-[3_1_560px] self-start rounded-3xl bg-white p-10 shadow-[0_24px_60px_rgba(14,19,17,0.1)] max-sm:p-6">
            <Suspense fallback={<div className="h-[420px]" aria-hidden="true" />}>
              <ApplicationPanel />
            </Suspense>
          </div>
          <ol className="flex flex-[2_1_300px] flex-col self-start pt-24 max-lg:pt-0">
            {[
              ["Apply", "Tell us who you are and where you work. It takes two minutes."],
              ["Get verified", "Our team checks your details and approves your account."],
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

async function ApplicationPanel() {
  const profile = await getCurrentProfile();

  if (!profile) {
    return (
      <div className="flex flex-col items-start gap-5">
        <h2 className="font-serif text-[36px] leading-none font-medium">Start with a Keystead account</h2>
        <p className="max-w-[460px] leading-relaxed text-body">
          Create an account (or sign in), and you&apos;ll come straight back here to finish your application.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href="/sign-up?next=/become-an-agent" className="rounded-full bg-ink px-7 py-4 text-sm font-semibold text-ivory">
            Create an account
          </Link>
          <Link href="/sign-in?next=/become-an-agent" className="rounded-full border border-ink-soft px-7 py-4 text-sm font-semibold">
            Sign in
          </Link>
        </div>
      </div>
    );
  }

  if (profile.role === "agent") redirect("/dashboard");
  if (profile.role === "admin") redirect("/admin");

  const supabase = await createServerSupabase();
  const { data: application } = await supabase
    .from("agent_applications")
    .select("full_name, agency, phone, licence_number, city, about, status, review_note, created_at")
    .eq("user_id", profile.user.id)
    .maybeSingle();

  if (application?.status === "pending") {
    return (
      <div role="status" className="flex flex-col gap-4">
        <p className="eyebrow text-bronze">Application received</p>
        <h2 className="font-serif text-[36px] leading-none font-medium">We&apos;re checking your details</h2>
        <p className="max-w-[480px] leading-relaxed text-body">
          Thanks, {application.full_name.split(" ")[0]}. Your application for {application.agency} is with our team. Once it&apos;s
          approved, this page takes you straight to your agent dashboard.
        </p>
      </div>
    );
  }

  const rejected = application?.status === "rejected";

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h2 className="font-serif text-[36px] leading-none font-medium">
          {rejected ? "Update your application" : "Apply to become an agent"}
        </h2>
        {rejected ? (
          <p className="rounded-xl bg-[#f6e9e4] px-4 py-3 text-sm leading-relaxed text-[#8a2e12]">
            Your last application wasn&apos;t approved{application?.review_note ? `: ${application.review_note}` : "."} You can update
            your details and send it again.
          </p>
        ) : (
          <p className="text-body">All fields are checked by our team before you can list.</p>
        )}
      </div>
      <ApplyForm
        again={rejected}
        defaults={application ?? { full_name: profile.fullName }}
      />
    </div>
  );
}
