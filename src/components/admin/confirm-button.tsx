"use client";

import { useRef, useState, useTransition } from "react";
import type { DecisionResult } from "@/app/admin/actions";

type ConfirmButtonProps = {
  run: () => Promise<DecisionResult>;
  label: string;
  confirmText: string;
  confirmLabel: string;
  doneText: string;
};

/*
  A two-step button: tap once to see what will happen, tap again to do it.
  Locked while it runs, so a double tap can't fire it twice.
*/
export function ConfirmButton({ run, label, confirmText, confirmLabel, doneText }: ConfirmButtonProps) {
  const [asking, setAsking] = useState(false);
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<{ done?: boolean; error?: string }>({});
  const lock = useRef(false);

  function confirm() {
    if (lock.current) return;
    lock.current = true;
    startTransition(async () => {
      const outcome = await run();
      lock.current = false;
      setResult(outcome.error ? { error: outcome.error } : { done: true });
    });
  }

  if (result.done) {
    return (
      <p role="status" className="text-sm font-semibold text-bronze">
        {doneText}
      </p>
    );
  }

  if (!asking) {
    return (
      <button
        type="button"
        onClick={() => setAsking(true)}
        className="rounded-full border border-line px-4 py-2 text-sm font-semibold text-body hover:border-ink-soft hover:text-ink"
      >
        {label}
      </button>
    );
  }

  return (
    <div className="flex flex-col items-end gap-2 text-right">
      <p className="max-w-[300px] text-sm leading-snug text-body">{confirmText}</p>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={() => setAsking(false)}
          className="rounded-full px-4 py-2 text-sm font-semibold"
        >
          Keep
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={confirm}
          className="rounded-full bg-[#8a2e12] px-4 py-2 text-sm font-semibold text-white disabled:cursor-wait disabled:opacity-60"
        >
          {pending ? "Working…" : confirmLabel}
        </button>
      </div>
      {result.error && (
        <p role="alert" className="text-sm text-[#8a2e12]">
          {result.error}
        </p>
      )}
    </div>
  );
}
