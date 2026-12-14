"use client";

import { useRef, useState, useTransition } from "react";
import { setEnquiryStatus } from "@/app/dashboard/actions";

type Status = "new" | "replied" | "viewing_booked" | "closed";

const options: { value: Status; label: string }[] = [
  { value: "new", label: "New" },
  { value: "replied", label: "Replied" },
  { value: "viewing_booked", label: "Viewing booked" },
  { value: "closed", label: "Closed" },
];

/* Nigerian numbers in WhatsApp's format: 0803 123 4567 becomes 2348031234567. */
function toWhatsApp(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("234")) return digits;
  if (digits.startsWith("0")) return `234${digits.slice(1)}`;
  return digits;
}

type EnquiryActionsProps = {
  id: string;
  status: Status;
  name: string;
  email: string;
  phone: string | null;
  listingTitle: string;
  agentName: string;
};

/*
  Reply buttons and status for one enquiry.
  Replying on WhatsApp opens a ready-written message and marks the
  enquiry as replied, so the buyer sees it moving on their account page.
*/
export function EnquiryActions({ id, status: initial, name, email, phone, listingTitle, agentName }: EnquiryActionsProps) {
  const [status, setStatus] = useState<Status>(initial);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const lock = useRef(false);

  function change(next: Status) {
    if (lock.current || next === status) return;
    lock.current = true;
    const previous = status;
    setStatus(next); // show it straight away, undo if the save fails
    setError(null);
    startTransition(async () => {
      const result = await setEnquiryStatus(id, next);
      lock.current = false;
      if (result?.error) {
        setStatus(previous);
        setError(result.error);
      }
    });
  }

  const firstName = name.split(" ")[0];
  const message = `Hello ${firstName}, this is ${agentName} from Keystead, about your enquiry on ${listingTitle}. When would you like to come for a viewing?`;
  const whatsapp = phone ? `https://wa.me/${toWhatsApp(phone)}?text=${encodeURIComponent(message)}` : null;
  const mail = `mailto:${email}?subject=${encodeURIComponent(`Your enquiry: ${listingTitle}`)}&body=${encodeURIComponent(message)}`;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        {whatsapp && (
          <a
            href={whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => status === "new" && change("replied")}
            className="inline-flex items-center gap-2 rounded-full bg-[#1f6b45] px-5 py-3 text-sm font-semibold text-white hover:bg-[#185637]"
          >
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M4 20l1.3-3.9A8 8 0 1 1 8 19z" />
            </svg>
            Reply on WhatsApp
          </a>
        )}
        {phone && (
          <a href={`tel:${phone}`} className="rounded-full border border-ink-soft px-5 py-3 text-sm font-semibold hover:bg-ink hover:text-ivory">
            Call
          </a>
        )}
        <a
          href={mail}
          onClick={() => status === "new" && change("replied")}
          className="rounded-full border border-ink-soft px-5 py-3 text-sm font-semibold hover:bg-ink hover:text-ivory"
        >
          Email
        </a>
      </div>

      <fieldset className="flex flex-wrap items-center gap-2">
        <legend className="mb-2 text-xs font-semibold text-muted">Status</legend>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={status === option.value}
            disabled={pending}
            onClick={() => change(option.value)}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors disabled:cursor-wait ${
              status === option.value ? "bg-ink text-ivory" : "bg-white text-body hover:bg-sand/60"
            }`}
          >
            {option.label}
          </button>
        ))}
      </fieldset>
      {error && (
        <p role="alert" className="text-sm text-[#8a2e12]">
          {error}
        </p>
      )}
    </div>
  );
}
