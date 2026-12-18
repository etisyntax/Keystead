import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { signOut } from "@/app/auth/actions";
import { PasswordForm } from "@/components/account/password-form";
import { ProfileForm } from "@/components/account/profile-form";
import { getCurrentProfile } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Settings" };

const card = "flex min-w-0 flex-[1_1_380px] flex-col gap-5 rounded-[18px] border border-[#e3dccf] bg-white p-7 max-sm:p-5";

/* Your details, password, and signing out. Shared by buyers, agents and admins. */
export default async function SettingsPage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/sign-in?next=/account/settings");

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start gap-5">
        <section aria-labelledby="details-heading" className={card}>
          <div className="flex flex-col gap-1">
            <h2 id="details-heading" className="text-[17px] font-bold">
              Your details
            </h2>
            <p className="text-sm text-body">
              {profile.role === "user" ? "Agents see this name when you send an enquiry." : "This is the name on your account."}
            </p>
          </div>
          <ProfileForm fullName={profile.fullName} email={profile.user.email ?? ""} />
        </section>

        <section aria-labelledby="password-heading" className={card}>
          <div className="flex flex-col gap-1">
            <h2 id="password-heading" className="text-[17px] font-bold">
              Password
            </h2>
            <p className="text-sm text-body">Use at least 8 characters.</p>
          </div>
          <PasswordForm />
        </section>
      </div>

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-[18px] border border-[#e3dccf] bg-white px-7 py-5 max-sm:px-5">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-[15px] font-bold">Sign out</h2>
          <p className="text-sm text-body">Signed in as {profile.user.email}</p>
        </div>
        <form action={signOut}>
          <button type="submit" className="h-11 rounded-xl border border-ink-soft px-5 text-sm font-semibold hover:bg-ivory">
            Sign out
          </button>
        </form>
      </section>
    </div>
  );
}
