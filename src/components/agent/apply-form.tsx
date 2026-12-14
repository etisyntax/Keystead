"use client";

import { useActionState } from "react";
import { type ApplyState, applyAsAgent } from "@/app/become-an-agent/actions";
import { cities } from "@/lib/filters";

const fieldClass = "h-12 w-full rounded-xl border border-line bg-white px-4 text-[15px] text-ink-soft";
const labelClass = "flex flex-col gap-1.5 text-xs font-semibold text-body";

type Defaults = { full_name?: string; agency?: string; phone?: string; licence_number?: string | null; city?: string; about?: string };

/* Agent application. Pending state blocks a second submit. */
export function ApplyForm({ defaults = {}, again = false }: { defaults?: Defaults; again?: boolean }) {
  const [state, action, pending] = useActionState<ApplyState, FormData>(applyAsAgent, undefined);

  return (
    <form action={action} className="flex flex-col gap-5">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,240px),1fr))] gap-5">
        <label className={labelClass}>
          Full name
          <input name="full_name" required minLength={2} defaultValue={defaults.full_name} autoComplete="name" className={fieldClass} />
        </label>
        <label className={labelClass}>
          Agency or company
          <input name="agency" required minLength={2} defaultValue={defaults.agency} autoComplete="organization" className={fieldClass} />
        </label>
        <label className={labelClass}>
          Phone (WhatsApp)
          <input
            name="phone"
            type="tel"
            required
            placeholder="0803 123 4567"
            defaultValue={defaults.phone}
            autoComplete="tel"
            className={fieldClass}
          />
        </label>
        <label className={labelClass}>
          City you work in
          <select name="city" required defaultValue={defaults.city ?? ""} className={fieldClass}>
            <option value="" disabled>
              Choose a city
            </option>
            {cities.map((city) => (
              <option key={city}>{city}</option>
            ))}
          </select>
        </label>
      </div>
      <label className={labelClass}>
        Licence or registration number (optional)
        <input name="licence_number" maxLength={60} defaultValue={defaults.licence_number ?? ""} className={fieldClass} />
        <span className="font-normal text-muted">For example your NIESV, ERCAAN or CAC number. It speeds up approval.</span>
      </label>
      <label className={labelClass}>
        About your work (optional)
        <textarea
          name="about"
          rows={4}
          maxLength={1000}
          defaultValue={defaults.about}
          placeholder="Areas you cover, the kind of homes you sell or let, years of experience."
          className="w-full resize-y rounded-xl border border-line bg-white px-4 py-3 text-[15px] leading-relaxed text-ink-soft"
        />
      </label>

      {state?.error && (
        <p role="alert" className="rounded-xl bg-[#f6e9e4] px-4 py-3 text-sm text-[#8a2e12]">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        aria-disabled={pending}
        className="h-[52px] self-start rounded-xl bg-ink px-8 text-sm font-bold text-ivory hover:bg-ink-soft disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? "Sending…" : again ? "Send application again" : "Send application"}
      </button>
    </form>
  );
}
