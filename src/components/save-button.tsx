"use client";

import { useState } from "react";

/*
  Heart button on a listing photo.
  For now it only remembers the choice on screen; once accounts exist
  it will save to the user's favourites in Supabase.
*/
type SaveButtonProps = {
  title: string;
  /** "photo" floats on a listing photo, "plain" sits on the page background. */
  variant?: "photo" | "plain";
};

export function SaveButton({ title, variant = "photo" }: SaveButtonProps) {
  const [saved, setSaved] = useState(false);

  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? `Remove ${title} from saved homes` : `Save ${title}`}
      onClick={() => setSaved((value) => !value)}
      className={`flex size-11 shrink-0 items-center justify-center rounded-full text-ink transition-colors ${
        variant === "photo" ? "bg-ivory/90 backdrop-blur hover:bg-ivory" : "border border-line bg-white hover:border-ink-soft"
      }`}
    >
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill={saved ? "#7a5a2b" : "none"} stroke={saved ? "#7a5a2b" : "currentColor"} strokeWidth="1.8">
        <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
      </svg>
    </button>
  );
}
