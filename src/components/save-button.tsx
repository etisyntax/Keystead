"use client";

import { useAuth } from "@/components/auth-provider";

type SaveButtonProps = {
  listingId: string;
  title: string;
  /** "photo" floats on a listing photo, "plain" sits on the page background. */
  variant?: "photo" | "plain";
};

/*
  Heart button. Signed in: saves to your account in Supabase.
  Signed out: takes you to sign in, then back to this page.
  While a save is in flight the button is disabled, so a double tap
  can't save and unsave in one go.
*/
export function SaveButton({ listingId, title, variant = "photo" }: SaveButtonProps) {
  const { savedIds, pendingIds, toggleSave } = useAuth();
  const saved = savedIds.has(listingId);
  const pending = pendingIds.has(listingId);

  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? `Remove ${title} from saved homes` : `Save ${title}`}
      disabled={pending}
      onClick={() => toggleSave(listingId)}
      className={`flex size-11 shrink-0 items-center justify-center rounded-full text-ink transition-colors disabled:cursor-wait ${
        variant === "photo" ? "bg-ivory/90 backdrop-blur hover:bg-ivory" : "border border-line bg-white hover:border-ink-soft"
      }`}
    >
      <svg
        aria-hidden="true"
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill={saved ? "#7a5a2b" : "none"}
        stroke={saved ? "#7a5a2b" : "currentColor"}
        strokeWidth="1.8"
      >
        <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
      </svg>
    </button>
  );
}
