"use client";

import { useActionState } from "react";
import { type InviteState, inviteAgent } from "@/app/admin/actions";

const fieldClass = "h-12 w-full rounded-xl border border-line bg-white px-4 text-[15px] text-ink-soft";
const labelClass = "flex flex-col gap-1.5 text-xs font-semibold text-body";

/*
  Invite an agent by email. The button locks while it saves,
  so a double tap can't send the same invite twice.
  The fields clear after each successful invite (the key changes).
*/
export function InviteForm() {
  const [state, action, pending] = useActionState<InviteState, FormData>(inviteAgent, undefined);

  return (
    <form key={state?.key} action={action} className="flex flex-col gap-5">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-5">
        <label className={labelClass}>
          Email they will sign up with
          <input name="email" type="email" required autoComplete="off" placeholder="name@agency.com" className={fieldClass} />
        </label>
        <label className={labelClass}>
          Full name
          <input name="full_name" required minLength={2} maxLength={120} autoComplete="off" className={fieldClass} />
        </label>
        <label className={labelClass}>
          Agency or company
          <input name="agency" required minLength={2} maxLength={120} autoComplete="off" className={fieldClass} />
        </label>
        <label className={labelClass}>
          Phone, for WhatsApp (optional)
          <input name="phone" type="tel" autoComplete="off" placeholder="0803 123 4567" className={fieldClass} />
        </label>
      </div>

      {state?.error && (
        <p role="alert" className="rounded-xl bg-[#f6e9e4] px-4 py-3 text-sm text-[#8a2e12]">
          {state.error}
        </p>
      )}
      {state?.done && (
        <p role="status" className="rounded-xl bg-[#e6efe8] px-4 py-3 text-sm text-[#24543a]">
          {state.done}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        aria-disabled={pending}
        className="h-[52px] self-start rounded-xl bg-ink px-8 text-sm font-bold text-ivory hover:bg-ink-soft disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? "Adding…" : "Add agent"}
      </button>
    </form>
  );
}
