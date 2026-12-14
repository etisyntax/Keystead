import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cache } from "react";

/*
  Supabase client that acts as the signed-in visitor.
  It reads their session from cookies, so the database's security rules
  see who they are (auth.uid()). Use it in Server Actions, route handlers
  and dynamic pages; reading cookies makes a page dynamic.
*/
export async function createServerSupabase() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (cookiesToSet) => {
          try {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // Called from a Server Component, where cookies are read-only.
            // Safe to ignore: the proxy refreshes the session on every request.
          }
        },
      },
    },
  );
}

/*
  The signed-in user, verified with Supabase Auth, or null.
  React's cache() means the account layout and page share one lookup
  per request instead of asking Supabase twice.
*/
export const getCurrentUser = cache(async () => {
  const supabase = await createServerSupabase();
  const { data } = await supabase.auth.getUser();
  return data.user;
});

/* The signed-in user's profile row (name and role), once per request. */
export const getCurrentProfile = cache(async () => {
  const user = await getCurrentUser();
  if (!user) return null;
  const supabase = await createServerSupabase();
  const { data } = await supabase.from("profiles").select("full_name, role").eq("id", user.id).maybeSingle();
  return { user, fullName: (data?.full_name as string | null) ?? "", role: (data?.role as string | null) ?? "user" };
});
