"use client";

import { type FormEvent, useRef, useState } from "react";

type Status = "idle" | "sending" | "sent";

const fieldClass =
  "w-full rounded-xl border border-line bg-white px-4 text-[15px] text-ink-soft placeholder:text-muted/70";
const labelClass = "flex flex-col gap-1.5 text-xs font-semibold text-body";

/*
  Enquiry form on a property page.
  Demo for now: it waits briefly and shows a confirmation. Once Supabase is
  connected this calls a Server Action that saves the enquiry for the agent.

  Double tap guard: the ref flips synchronously, before React re-renders,
  so even two taps in the same instant only send once.
*/
export function EnquiryForm({ propertyTitle, agentName }: { propertyTitle: string; agentName: string }) {
  const [status, setStatus] = useState<Status>("idle");
  const [name, setName] = useState("");
  const sendingRef = useRef(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sendingRef.current) return;
    sendingRef.current = true;
    setStatus("sending");

    const data = new FormData(event.currentTarget);
    setName(String(data.get("name") ?? "").split(" ")[0]);

    // TODO: replace with a Server Action that inserts into the enquiries table.
    await new Promise((resolve) => setTimeout(resolve, 900));
    setStatus("sent");
  }

  if (status === "sent") {
    return (
      <div role="status" className="flex flex-col gap-2 rounded-2xl bg-ivory p-5">
        <p className="font-serif text-2xl font-medium">Thank you{name ? `, ${name}` : ""}.</p>
        <p className="text-sm leading-relaxed text-body">
          Your enquiry about {propertyTitle} is with {agentName}. Replies come to the email you gave.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
      <label className={labelClass}>
        Full name
        <input name="name" required autoComplete="name" className={`${fieldClass} h-12`} />
      </label>
      <label className={labelClass}>
        Email
        <input name="email" type="email" required autoComplete="email" className={`${fieldClass} h-12`} />
      </label>
      <label className={labelClass}>
        Phone (optional)
        <input name="phone" type="tel" autoComplete="tel" className={`${fieldClass} h-12`} />
      </label>
      <label className={labelClass}>
        Message
        <textarea
          name="message"
          rows={4}
          required
          defaultValue={`Hello, I'm interested in ${propertyTitle}. Is it still available for a viewing?`}
          className={`${fieldClass} resize-y py-3 leading-relaxed`}
        />
      </label>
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
