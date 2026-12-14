"use client";

import { useActionState } from "react";
import { type ProfileState, updateProfile } from "@/app/auth/actions";

/* Edit your display name. Pending state blocks a second submit. */
export function ProfileForm({ fullName, email }: { fullName: string; email: string }) {
  const [state, action, pending] = useActionState<ProfileState, FormData>(updateProfile, undefined);

  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-xs font-semibold text-body">
        Full name
        <input
          name="full_name"
          required
          minLength={2}
          maxLength={120}
          defaultValue={fullName}
          autoComplete="name"
          className="h-12 rounded-xl border border-line bg-white px-4 text-[15px] text-ink-soft"
        />
      </label>
      <div className="flex flex-col gap-1.5 text-xs font-semibold text-body">
        Email
        <p className="flex h-12 items-center rounded-xl bg-ivory px-4 text-[15px] font-normal text-muted">{email}</p>
      </div>

      {state?.error && (
        <p role="alert" className="text-sm text-[#8a2e12]">
          {state.error}
        </p>
      )}
      {state?.saved && !pending && (
        <p role="status" className="text-sm text-bronze">
          Saved.
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        aria-disabled={pending}
        className="h-12 self-start rounded-xl bg-ink px-6 text-sm font-bold text-ivory hover:bg-ink-soft disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? "Saving…" : "Save changes"}
      </button>
    </form>
  );
}
