"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { type PasswordState, type ResetState, requestPasswordReset, setNewPassword } from "@/app/auth/actions";

const fieldClass = "h-12 w-full rounded-xl border border-line bg-white px-4 text-[15px] text-ink-soft";
const labelClass = "flex flex-col gap-1.5 text-xs font-semibold text-body";
const buttonClass =
  "mt-1 h-[52px] rounded-xl bg-ink text-sm font-bold text-ivory transition-colors hover:bg-ink-soft disabled:cursor-wait disabled:opacity-70";

function Alert({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="rounded-xl bg-[#f6e9e4] px-4 py-3 text-sm text-[#8a2e12]">
      {children}
    </p>
  );
}

/* Step 1: ask for the email. The button locks while sending, so one tap sends one email. */
export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState<ResetState, FormData>(requestPasswordReset, undefined);

  if (state?.notice) {
    return (
      <div role="status" className="flex flex-col gap-3">
        <h1 className="font-serif text-[40px] leading-none font-medium">Check your email</h1>
        <p className="leading-relaxed text-body">{state.notice}</p>
        <p className="text-sm text-muted">Nothing after a few minutes? Check your spam folder.</p>
        <Link href="/sign-in" className="mt-2 text-sm font-semibold text-bronze hover:underline">
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <h1 className="font-serif text-[40px] leading-none font-medium">Forgot your password?</h1>
        <p className="text-body">Enter your email and we&apos;ll send you a link to set a new one.</p>
      </div>
      {state?.error && <Alert>{state.error}</Alert>}
      <label className={labelClass}>
        Email
        <input name="email" type="email" required autoComplete="email" defaultValue={state?.email ?? ""} className={fieldClass} />
      </label>
      <button type="submit" disabled={pending} aria-disabled={pending} className={buttonClass}>
        {pending ? "Sending…" : "Send reset link"}
      </button>
      <p className="text-center text-sm text-body">
        Remembered it?{" "}
        <Link href="/sign-in" className="font-semibold text-ink underline-offset-4 hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}

/* Step 2: after the email link, choose the new password. */
export function NewPasswordForm() {
  const [state, action, pending] = useActionState<PasswordState, FormData>(setNewPassword, undefined);
  const [show, setShow] = useState(false);

  return (
    <form action={action} className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <h1 className="font-serif text-[40px] leading-none font-medium">Set a new password</h1>
        <p className="text-body">Use at least 8 characters. You&apos;ll be signed in straight after.</p>
      </div>
      {state?.error && <Alert>{state.error}</Alert>}
      <label className={labelClass}>
        New password
        <span className="relative">
          <input name="password" type={show ? "text" : "password"} required minLength={8} autoComplete="new-password" className={`${fieldClass} pr-20`} />
          <button
            type="button"
            onClick={() => setShow((value) => !value)}
            className="absolute top-1/2 right-2 -translate-y-1/2 rounded-lg px-3 py-2 text-xs font-semibold text-muted hover:text-ink"
          >
            {show ? "Hide" : "Show"}
          </button>
        </span>
      </label>
      <label className={labelClass}>
        Type it again
        <input name="confirm" type={show ? "text" : "password"} required minLength={8} autoComplete="new-password" className={fieldClass} />
      </label>
      <button type="submit" disabled={pending} aria-disabled={pending} className={buttonClass}>
        {pending ? "Saving…" : "Save new password"}
      </button>
    </form>
  );
}
