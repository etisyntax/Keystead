"use client";

import { useActionState, useRef } from "react";
import { changePassword, type PasswordState } from "@/app/auth/actions";

const fieldClass = "h-12 rounded-xl border border-line bg-white px-4 text-[15px] text-ink-soft";

/* Change password. Pending state blocks a double submit; the form clears after a save. */
export function PasswordForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState<PasswordState, FormData>(async (previous, formData) => {
    const result = await changePassword(previous, formData);
    if (result?.saved) formRef.current?.reset();
    return result;
  }, undefined);

  return (
    <form ref={formRef} action={action} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-xs font-semibold text-body">
        New password
        <input name="password" type="password" required minLength={8} autoComplete="new-password" className={fieldClass} />
      </label>
      <label className="flex flex-col gap-1.5 text-xs font-semibold text-body">
        Confirm new password
        <input name="confirm" type="password" required minLength={8} autoComplete="new-password" className={fieldClass} />
      </label>

      {state?.error && (
        <p role="alert" className="text-sm text-[#8a2e12]">
          {state.error}
        </p>
      )}
      {state?.saved && !pending && (
        <p role="status" className="text-sm text-bronze">
          Password updated.
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        aria-disabled={pending}
        className="h-12 self-start rounded-xl bg-ink px-6 text-sm font-bold text-ivory hover:bg-ink-soft disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? "Updating…" : "Update password"}
      </button>
    </form>
  );
}
