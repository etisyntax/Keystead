"use client";

import { useFormStatus } from "react-dom";

type PendingSubmitProps = {
  label: string;
  pendingLabel: string;
  className?: string;
};

/*
  Submit button for search and filter forms.
  It disables itself while the form is navigating, so a double tap
  can never send the same search twice.
*/
export function PendingSubmit({ label, pendingLabel, className = "" }: PendingSubmitProps) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      aria-disabled={pending}
      className={`flex items-center justify-center gap-2.5 font-bold transition-colors disabled:cursor-wait disabled:opacity-70 ${className}`}
    >
      {pending ? pendingLabel : label}
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M5 12h14M13 6l6 6-6 6" />
      </svg>
    </button>
  );
}
