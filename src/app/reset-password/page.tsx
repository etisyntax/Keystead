import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-page";
import { NewPasswordForm } from "@/components/auth/reset-forms";
import { getCurrentUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Set a new password", robots: { index: false } };

/* Where the reset email lands, already signed in by the link. */
export default function ResetPasswordPage() {
  return (
    <AuthCard>
      <Suspense fallback={<div className="h-[360px]" aria-hidden="true" />}>
        <ResetPanel />
      </Suspense>
    </AuthCard>
  );
}

async function ResetPanel() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <div className="flex flex-col gap-3">
        <h1 className="font-serif text-[40px] leading-none font-medium">This link has expired</h1>
        <p className="leading-relaxed text-body">
          Reset links work once, for a short time, on the device that asked for them. Ask for a new one and open it here.
        </p>
        <Link href="/forgot-password" className="mt-2 self-start rounded-xl bg-ink px-6 py-3.5 text-sm font-bold text-ivory hover:bg-ink-soft">
          Send a new link
        </Link>
      </div>
    );
  }
  return <NewPasswordForm />;
}
