"use client";

import { useRef, useState, useTransition } from "react";
import { deleteListing, setAvailability, submitForReview } from "@/app/dashboard/actions";
import type { ReviewStatus } from "@/lib/agent-data";
import type { Availability } from "@/lib/listings";

type ListingActionsProps = {
  id: string;
  reviewStatus: ReviewStatus;
  availability: Availability;
  mode: "buy" | "rent";
  photoCount: number;
};

/*
  The buttons on a listing's manage page: send for approval,
  mark sold or let, delete. One action at a time; delete asks twice
  (inline, no browser pop-up) because it can't be undone.
*/
export function ListingActions({ id, reviewStatus, availability, mode, photoCount }: ListingActionsProps) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const lock = useRef(false);

  function act(task: () => Promise<{ error?: string; ok?: boolean } | undefined | void>, success?: string) {
    if (lock.current) return;
    lock.current = true;
    setMessage(null);
    startTransition(async () => {
      const result = await task();
      lock.current = false;
      if (result && "error" in result && result.error) setMessage(result.error);
      else if (success) setMessage(success);
    });
  }

  const canSubmit = reviewStatus === "draft" || reviewStatus === "rejected";
  const goneLabel = mode === "rent" ? "let" : "sold";

  return (
    <div className="flex flex-col gap-4">
      {canSubmit && (
        <button
          type="button"
          disabled={pending || photoCount === 0}
          onClick={() => act(() => submitForReview(id), "Sent for approval. We'll review it shortly.")}
          className="h-[52px] rounded-xl bg-champagne px-6 text-sm font-bold text-ink hover:bg-champagne-light disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? "Sending…" : reviewStatus === "rejected" ? "Send for approval again" : "Send for approval"}
        </button>
      )}
      {canSubmit && photoCount === 0 && <p className="text-sm text-muted">Add at least one photo first.</p>}

      {reviewStatus === "approved" &&
        (availability === "available" ? (
          <button
            type="button"
            disabled={pending}
            onClick={() => act(() => setAvailability(id, goneLabel), `Marked as ${goneLabel}. It has left search results.`)}
            className="h-12 rounded-xl border border-ink-soft px-6 text-sm font-semibold hover:bg-ink hover:text-ivory disabled:opacity-60"
          >
            Mark as {goneLabel}
          </button>
        ) : (
          <button
            type="button"
            disabled={pending}
            onClick={() => act(() => setAvailability(id, "available"), "Back on the market.")}
            className="h-12 rounded-xl border border-ink-soft px-6 text-sm font-semibold hover:bg-ink hover:text-ivory disabled:opacity-60"
          >
            Put back on the market
          </button>
        ))}

      {message && (
        <p role="status" className="text-sm text-body">
          {message}
        </p>
      )}

      <div className="mt-4 border-t border-line pt-5">
        {confirmDelete ? (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-body">Delete this listing and its photos? This can&apos;t be undone.</p>
            <div className="flex gap-3">
              <button
                type="button"
                disabled={pending}
                onClick={() => act(() => deleteListing(id))}
                className="rounded-xl bg-[#8a2e12] px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"
              >
                {pending ? "Deleting…" : "Yes, delete"}
              </button>
              <button type="button" onClick={() => setConfirmDelete(false)} className="rounded-xl px-5 py-3 text-sm font-semibold">
                Keep it
              </button>
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirmDelete(true)} className="text-sm font-semibold text-[#8a2e12] hover:underline">
            Delete listing
          </button>
        )}
      </div>
    </div>
  );
}
