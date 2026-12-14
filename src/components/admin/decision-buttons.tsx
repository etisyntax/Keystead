"use client";

import { useRef, useState, useTransition } from "react";
import type { DecisionResult } from "@/app/admin/actions";

type DecisionButtonsProps = {
  decide: (approve: boolean, note: string) => Promise<DecisionResult>;
  approveLabel: string;
  rejectLabel: string;
  notePlaceholder: string;
};

/*
  Approve / reject, with an optional note for rejections, shown inline.
  Locked while a decision saves, so a double tap can't decide twice.
*/
export function DecisionButtons({ decide, approveLabel, rejectLabel, notePlaceholder }: DecisionButtonsProps) {
  const [pending, startTransition] = useTransition();
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");
  const [result, setResult] = useState<{ done?: string; error?: string }>({});
  const lock = useRef(false);

  function submit(approve: boolean) {
    if (lock.current) return;
    lock.current = true;
    setResult({});
    startTransition(async () => {
      const outcome = await decide(approve, note);
      lock.current = false;
      setResult(outcome.error ? { error: outcome.error } : { done: approve ? "Approved." : "Sent back with your note." });
    });
  }

  if (result.done) {
    return (
      <p role="status" className="text-sm font-semibold text-bronze">
        {result.done}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {rejecting && (
        <label className="flex flex-col gap-1.5 text-xs font-semibold text-body">
          Note for the agent
          <textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            rows={3}
            maxLength={500}
            placeholder={notePlaceholder}
            className="w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-ink-soft"
          />
        </label>
      )}
      <div className="flex flex-wrap gap-2">
        {!rejecting && (
          <button
            type="button"
            disabled={pending}
            onClick={() => submit(true)}
            className="rounded-full bg-ink px-5 py-3 text-sm font-semibold text-ivory hover:bg-ink-soft disabled:cursor-wait disabled:opacity-60"
          >
            {pending ? "Saving…" : approveLabel}
          </button>
        )}
        {rejecting ? (
          <>
            <button
              type="button"
              disabled={pending}
              onClick={() => submit(false)}
              className="rounded-full bg-[#8a2e12] px-5 py-3 text-sm font-semibold text-white disabled:cursor-wait disabled:opacity-60"
            >
              {pending ? "Saving…" : rejectLabel}
            </button>
            <button type="button" onClick={() => setRejecting(false)} className="rounded-full px-5 py-3 text-sm font-semibold">
              Cancel
            </button>
          </>
        ) : (
          <button
            type="button"
            disabled={pending}
            onClick={() => setRejecting(true)}
            className="rounded-full border border-ink-soft px-5 py-3 text-sm font-semibold hover:bg-white"
          >
            {rejectLabel}
          </button>
        )}
      </div>
      {result.error && (
        <p role="alert" className="text-sm text-[#8a2e12]">
          {result.error}
        </p>
      )}
    </div>
  );
}
