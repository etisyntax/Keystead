"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState, useState } from "react";
import { type AuthState, signIn, signUp } from "@/app/auth/actions";

const fieldClass =
  "h-12 w-full rounded-xl border border-line bg-white px-4 text-[15px] text-ink-soft placeholder:text-muted/70";
const labelClass = "flex flex-col gap-1.5 text-xs font-semibold text-body";

/*
  Shared form for sign in and sign up.
  useActionState runs the Server Action and tracks "pending",
  which disables the button so a double tap only submits once.
*/
export function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? "";
  const linkError = searchParams.get("error") === "link";
  const [state, action, pending] = useActionState<AuthState, FormData>(mode === "sign-in" ? signIn : signUp, undefined);
  const [showPassword, setShowPassword] = useState(false);

  const isSignUp = mode === "sign-up";

  if (state?.notice) {
    return (
      <div role="status" className="flex flex-col gap-3">
        <h1 className="font-serif text-[40px] leading-none font-medium">Check your email</h1>
        <p className="leading-relaxed text-body">{state.notice}</p>
        <p className="text-sm text-muted">Didn&apos;t get it? Check your spam folder, or wait a minute and try again.</p>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-5">
      <input type="hidden" name="next" value={next} />

      <div className="flex flex-col gap-2">
        <h1 className="font-serif text-[44px] leading-none font-medium">{isSignUp ? "Create your account" : "Welcome back"}</h1>
        <p className="text-body">
          {isSignUp ? "Save homes you like and keep track of your enquiries." : "Sign in to see your saved homes and enquiries."}
        </p>
      </div>

      {linkError && !state?.error && (
        <p role="alert" className="rounded-xl bg-[#f6e9e4] px-4 py-3 text-sm text-[#8a2e12]">
          That link has expired or was already used. Sign in, or create your account again.
        </p>
      )}
      {state?.error && (
        <p role="alert" className="rounded-xl bg-[#f6e9e4] px-4 py-3 text-sm text-[#8a2e12]">
          {state.error}
        </p>
      )}

      {isSignUp && (
        <label className={labelClass}>
          Full name
          <input name="full_name" required minLength={2} maxLength={120} autoComplete="name" className={fieldClass} />
        </label>
      )}

      <label className={labelClass}>
        Email
        <input
          name="email"
          type="email"
          required
          autoComplete="email"
          defaultValue={state?.email ?? ""}
          className={fieldClass}
        />
      </label>

      <label className={labelClass}>
        <span className="flex items-baseline justify-between">
          Password
          {!isSignUp && (
            <Link href="/forgot-password" className="font-semibold text-bronze hover:underline">
              Forgot password?
            </Link>
          )}
        </span>
        <span className="relative">
          <input
            name="password"
            type={showPassword ? "text" : "password"}
            required
            minLength={isSignUp ? 8 : undefined}
            autoComplete={isSignUp ? "new-password" : "current-password"}
            className={`${fieldClass} pr-20`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            className="absolute top-1/2 right-2 -translate-y-1/2 rounded-lg px-3 py-2 text-xs font-semibold text-muted hover:text-ink"
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </span>
        {isSignUp && <span className="font-normal text-muted">At least 8 characters.</span>}
      </label>

      <button
        type="submit"
        disabled={pending}
        aria-disabled={pending}
        className="mt-1 h-[52px] rounded-xl bg-ink text-sm font-bold text-ivory transition-colors hover:bg-ink-soft disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? (isSignUp ? "Creating account…" : "Signing in…") : isSignUp ? "Create account" : "Sign in"}
      </button>

      <p className="text-center text-sm text-body">
        {isSignUp ? "Already have an account? " : "New to Keystead? "}
        <Link
          href={`${isSignUp ? "/sign-in" : "/sign-up"}${next ? `?next=${encodeURIComponent(next)}` : ""}`}
          className="border-b border-ink-soft font-semibold text-ink"
        >
          {isSignUp ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </form>
  );
}
