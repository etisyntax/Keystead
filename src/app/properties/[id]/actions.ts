"use server";

import { createPublicClient, isSupabaseConfigured } from "@/lib/supabase/public-client";

export type EnquiryResult = { ok: true } | { ok: false; error: string };

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/*
  Saves a "Book a viewing" enquiry.
  This runs on the server, so the checks here can't be skipped by editing
  the page. The database repeats the important ones (RLS and check
  constraints), so bad data is stopped twice.
*/
export async function sendEnquiry(listingId: string, formData: FormData): Promise<EnquiryResult> {
  // Honeypot: a hidden field real people never fill in. Bots usually do.
  // Pretend it worked so the bot moves on.
  if (String(formData.get("company") ?? "").trim()) return { ok: true };

  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const phone = String(formData.get("phone") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();

  if (name.length < 2 || name.length > 120) return { ok: false, error: "Please enter your full name." };
  if (!EMAIL.test(email)) return { ok: false, error: "Please enter a valid email address." };
  if (phone.length > 30) return { ok: false, error: "That phone number looks too long." };
  if (message.length < 5 || message.length > 2000) {
    return { ok: false, error: "Please write a message between 5 and 2,000 characters." };
  }

  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Enquiries are offline right now. Please try again later." };
  }

  // No .select() after insert: visitors may send enquiries but not read them back,
  // so asking for the new row would be refused by the security rules.
  const { error } = await createPublicClient().from("enquiries").insert({
    listing_id: listingId,
    name,
    email,
    phone: phone || null,
    message,
  });

  if (error) {
    console.error("sendEnquiry failed", error.message);
    return { ok: false, error: "Your enquiry could not be sent. Please try again in a moment." };
  }

  return { ok: true };
}
