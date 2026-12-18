"use server";

import { isSupabaseConfigured } from "@/lib/supabase/public-client";
import { createServerSupabase } from "@/lib/supabase/server";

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

  // Acts as the visitor: signed in, the enquiry is linked to their account
  // so it shows on their account page; signed out, it is sent anonymously.
  const supabase = await createServerSupabase();
  const { data: userData } = await supabase.auth.getUser();

  // No .select() after insert: visitors may send enquiries but not read them back,
  // so asking for the new row would be refused by the security rules.
  const { error } = await supabase.from("enquiries").insert({
    listing_id: listingId,
    user_id: userData.user?.id ?? null,
    name,
    email,
    phone: phone || null,
    message,
  });

  if (error?.message.includes("enquiry_duplicate")) {
    return { ok: false, error: "You've just sent an enquiry about this home. The agent will be in touch soon." };
  }
  if (error?.message.includes("enquiry_rate_limited")) {
    return { ok: false, error: "Too many enquiries in a short time. Please try again in an hour." };
  }
  if (error) {
    console.error("sendEnquiry failed", error.message);
    return { ok: false, error: "Your enquiry could not be sent. Please try again in a moment." };
  }

  return { ok: true };
}
