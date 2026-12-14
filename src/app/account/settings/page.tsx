import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PasswordForm } from "@/components/account/password-form";
import { ProfileForm } from "@/components/account/profile-form";
import { getCurrentProfile } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Settings" };

/* Account tab: your details and password, out of the way of everything else. */
export default async function SettingsPage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/sign-in?next=/account/settings");

  return (
    <div className="flex flex-wrap gap-10">
      <section aria-labelledby="details-heading" className="flex min-w-0 flex-[1_1_380px] flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h2 id="details-heading" className="font-serif text-[36px] leading-none font-medium">
            Your details
          </h2>
          <p className="text-body">Agents see this name when you send an enquiry.</p>
        </div>
        <div className="rounded-3xl bg-white p-8 shadow-[0_24px_60px_rgba(14,19,17,0.06)] max-sm:p-6">
          <ProfileForm fullName={profile.fullName} email={profile.user.email ?? ""} />
        </div>
      </section>

      <section aria-labelledby="password-heading" className="flex min-w-0 flex-[1_1_380px] flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h2 id="password-heading" className="font-serif text-[36px] leading-none font-medium">
            Password
          </h2>
          <p className="text-body">Use at least 8 characters.</p>
        </div>
        <div className="rounded-3xl bg-white p-8 shadow-[0_24px_60px_rgba(14,19,17,0.06)] max-sm:p-6">
          <PasswordForm />
        </div>
      </section>
    </div>
  );
}
