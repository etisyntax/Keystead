"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";

export type AuthState = { error?: string; notice?: string; email?: string } | undefined;

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/* Only follow redirects back into Keystead, never to another site. Empty when none was asked for. */
function safeNext(value: FormDataEntryValue | null) {
  const next = typeof value === "string" ? value : "";
  return next.startsWith("/") && !next.startsWith("//") ? next : "";
}

/* Where each kind of person lands after signing in: admins and agents go to their own pages. */
async function landingFor(supabase: Awaited<ReturnType<typeof createServerSupabase>>, userId: string, next: string) {
  const { data } = await supabase.from("profiles").select("role").eq("id", userId).maybeSingle();
  if (data?.role === "admin") return next.startsWith("/admin") ? next : "/admin";
  if (data?.role === "agent") return next.startsWith("/dashboard") ? next : "/dashboard";
  return next || "/account";
}

/* Supabase's error messages, reworded for people. */
function friendly(message: string) {
  const text = message.toLowerCase();
  if (text.includes("invalid login")) return "That email and password don't match. Please try again.";
  if (text.includes("email not confirmed")) return "Please confirm your email first. Check your inbox for the link we sent.";
  if (text.includes("already registered") || text.includes("already been registered")) {
    return "An account with this email already exists. Try signing in instead.";
  }
  if (text.includes("rate limit") || text.includes("too many")) return "Too many attempts. Please wait a minute and try again.";
  if (text.includes("password")) return message;
  return "Something went wrong. Please try again in a moment.";
}

export async function signIn(_state: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!EMAIL.test(email) || !password) return { error: "Enter your email and password.", email };

  const supabase = await createServerSupabase();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: friendly(error.message), email };

  redirect(await landingFor(supabase, data.user.id, safeNext(formData.get("next"))));
}

export async function signUp(_state: AuthState, formData: FormData): Promise<AuthState> {
  const fullName = String(formData.get("full_name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const next = safeNext(formData.get("next"));

  if (fullName.length < 2) return { error: "Please enter your full name.", email };
  if (!EMAIL.test(email)) return { error: "Please enter a valid email address.", email };
  if (password.length < 8) return { error: "Use at least 8 characters for your password.", email };

  // The confirmation email links back to this same site, wherever it is hosted.
  const origin = (await headers()).get("origin") ?? "";

  const supabase = await createServerSupabase();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName }, // copied into profiles by the database trigger
      emailRedirectTo: `${origin}/auth/callback${next ? `?next=${encodeURIComponent(next)}` : ""}`,
    },
  });
  if (error) return { error: friendly(error.message), email };

  // Email confirmation is on: no session yet until they click the link.
  if (!data.session) {
    return { notice: `We sent a confirmation link to ${email}. Open it to finish creating your account.`, email };
  }

  // Invited agents become agents the moment they sign up, so this sends them to their dashboard.
  redirect(await landingFor(supabase, data.session.user.id, next));
}

export async function signOut() {
  const supabase = await createServerSupabase();
  await supabase.auth.signOut();
  redirect("/");
}

export type ProfileState = { error?: string; saved?: boolean } | undefined;

export async function updateProfile(_state: ProfileState, formData: FormData): Promise<ProfileState> {
  const fullName = String(formData.get("full_name") ?? "").trim();
  if (fullName.length < 2 || fullName.length > 120) return { error: "Please enter your full name." };

  const supabase = await createServerSupabase();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) redirect("/sign-in?next=/account");

  const { error } = await supabase.from("profiles").update({ full_name: fullName }).eq("id", userData.user.id);
  if (error) return { error: "Your name could not be saved. Please try again." };

  revalidatePath("/account", "layout"); // refreshes the greeting too
  return { saved: true };
}

export type PasswordState = { error?: string; saved?: boolean } | undefined;

export async function changePassword(_state: PasswordState, formData: FormData): Promise<PasswordState> {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (password.length < 8) return { error: "Use at least 8 characters." };
  if (password !== confirm) return { error: "The two passwords don't match." };

  const supabase = await createServerSupabase();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) redirect("/sign-in?next=/account/settings");

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    const text = error.message.toLowerCase();
    if (text.includes("different from the old")) return { error: "Choose a password different from your current one." };
    return { error: friendly(error.message) };
  }
  return { saved: true };
}

export type ResetState = { error?: string; notice?: string; email?: string } | undefined;

/*
  Sends a "set a new password" link. The answer is the same whether or not
  the email has an account, so nobody can use this to find out who signed up.
*/
export async function requestPasswordReset(_state: ResetState, formData: FormData): Promise<ResetState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!EMAIL.test(email)) return { error: "Please enter a valid email address.", email };

  const origin = (await headers()).get("origin") ?? "";
  const supabase = await createServerSupabase();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/callback?next=${encodeURIComponent("/reset-password")}`,
  });
  if (error) {
    const text = error.message.toLowerCase();
    if (text.includes("rate limit") || text.includes("security purposes") || text.includes("too many")) {
      return { error: "Too many attempts. Please wait a minute and try again.", email };
    }
    console.error("requestPasswordReset failed", error.message);
  }
  return {
    notice: `If ${email} has a Keystead account, a link to set a new password is on its way. Open it on this device.`,
    email,
  };
}

/* Sets the new password after the email link signed them in, then takes them home. */
export async function setNewPassword(_state: PasswordState, formData: FormData): Promise<PasswordState> {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (password.length < 8) return { error: "Use at least 8 characters." };
  if (password !== confirm) return { error: "The two passwords don't match." };

  const supabase = await createServerSupabase();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return { error: "This link has expired. Ask for a new one." };

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    const text = error.message.toLowerCase();
    if (text.includes("different from the old")) return { error: "Choose a password different from your old one." };
    return { error: friendly(error.message) };
  }
  redirect(await landingFor(supabase, userData.user.id, ""));
}
