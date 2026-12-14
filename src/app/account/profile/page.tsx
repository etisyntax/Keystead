import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ProfileForm } from "@/components/account/profile-form";
import { getCurrentProfile } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Profile" };

/* Account tab 3: your details, on their own quiet page. */
export default async function ProfilePage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/sign-in?next=/account/profile");

  return (
    <div className="flex max-w-[560px] flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h2 className="font-serif text-[40px] leading-none font-medium">Your details</h2>
        <p className="text-body">This name is shown to agents when you send an enquiry.</p>
      </div>
      <div className="rounded-3xl bg-white p-8 shadow-[0_24px_60px_rgba(14,19,17,0.06)] max-sm:p-6">
        <ProfileForm fullName={profile.fullName} email={profile.user.email ?? ""} />
      </div>
    </div>
  );
}
