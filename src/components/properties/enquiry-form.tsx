"use client";

import { type FormEvent, useRef, useState } from "react";
import { sendEnquiry } from "@/app/properties/[id]/actions";
import { useAuth } from "@/components/auth-provider";

type Status = "idle" | "sending" | "sent";

const fieldClass =
  "w-full rounded-xl border border-line bg-white px-4 text-[15px] text-ink-soft placeholder:text-muted/70";
const labelClass = "flex flex-col gap-1.5 text-xs font-semibold text-body";

type EnquiryFormProps = {
  listingId: string;
  propertyTitle: string;
  agentName: string;
};

/*
  Enquiry form on a property page. It calls the sendEnquiry Server Action,
  which saves the enquiry in Supabase for the agent.

  Double tap guard: the ref flips synchronously, before React re-renders,
  so even two taps in the same instant only send one enquiry.
*/
export function EnquiryForm({ listingId, propertyTitle, agentName }: EnquiryFormProps) {
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [firstName, setFirstName] = useState("");
  const sendingRef = useRef(false);
  const { user } = useAuth();
  // Signed in: fill in their details. key on the form re-applies them once known.
  const knownName = (user?.user_metadata?.full_name as string | undefined) ?? "";
  const knownEmail = user?.email ?? "";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sendingRef.current) return;
    sendingRef.current = true;
    setStatus("sending");
    setError(null);

    const data = new FormData(event.currentTarget);

    try {
      const result = await sendEnquiry(listingId, data);
      if (result.ok) {
        setFirstName(String(data.get("name") ?? "").trim().split(" ")[0]);
        setStatus("sent");
        return;
      }
      setError(result.error);
    } catch {
      setError("Your enquiry could not be sent. Check your connection and try again.");
    }

    // Only unlock after a failure, so the visitor can fix the form and retry.
    sendingRef.current = false;
    setStatus("idle");
  }

  if (status === "sent") {
    return (
      <div role="status" className="flex flex-col gap-2 rounded-2xl bg-ivory p-5">
        <p className="font-serif text-2xl font-medium">Thank you{firstName ? `, ${firstName}` : ""}.</p>
        <p className="text-sm leading-relaxed text-body">
          Your enquiry about {propertyTitle} is with {agentName}. Replies come to the email you gave.
        </p>
      </div>
    );
  }

  return (
    <form key={user?.id ?? "guest"} onSubmit={handleSubmit} className="flex flex-col gap-3.5">
      <label className={labelClass}>
        Full name
        <input
          name="name"
          required
          minLength={2}
          maxLength={120}
          autoComplete="name"
          defaultValue={knownName}
          className={`${fieldClass} h-12`}
        />
      </label>
      <label className={labelClass}>
        Email
        <input name="email" type="email" required autoComplete="email" defaultValue={knownEmail} className={`${fieldClass} h-12`} />
      </label>
      <label className={labelClass}>
        Phone (optional)
        <input name="phone" type="tel" maxLength={30} autoComplete="tel" className={`${fieldClass} h-12`} />
      </label>
      <label className={labelClass}>
        Message
        <textarea
          name="message"
          rows={4}
          required
          minLength={5}
          maxLength={2000}
          defaultValue={`Hello, I'm interested in ${propertyTitle}. Is it still available for a viewing?`}
          className={`${fieldClass} resize-y py-3 leading-relaxed`}
        />
      </label>

      {/* Honeypot for spam bots: hidden from people and screen readers. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Company
          <input name="company" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-[#f6e9e4] px-4 py-3 text-sm text-[#8a2e12]">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={status === "sending"}
        aria-disabled={status === "sending"}
        className="mt-1 h-[52px] rounded-xl bg-ink text-sm font-bold text-ivory transition-colors hover:bg-ink-soft disabled:cursor-wait disabled:opacity-70"
      >
        {status === "sending" ? "Sending…" : "Send enquiry"}
      </button>
    </form>
  );
}
