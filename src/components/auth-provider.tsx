"use client";

import type { User } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import { createContext, type ReactNode, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { Role } from "@/lib/sample-data";
import { getBrowserSupabase } from "@/lib/supabase/browser";

type AuthContextValue = {
  user: User | null;
  /** guest when signed out; otherwise the role stored on their profile. */
  role: Role;
  /** False until we know whether someone is signed in, so the header doesn't flicker. */
  ready: boolean;
  savedIds: Set<string>;
  pendingIds: Set<string>;
  toggleSave: (listingId: string) => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

const EMPTY = new Set<string>();

const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);

/*
  Knows who is signed in and which homes they saved, for every page.
  Saving and unsaving go straight to Supabase from the browser;
  the security rules only allow a person to touch their own saved rows.
*/
export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [profileRole, setProfileRole] = useState<{ userId: string; role: Role } | null>(null);
  const [ready, setReady] = useState(!configured);
  // Saved ids are stored with the id of the person they belong to, so a
  // stale list never shows after signing out or switching accounts.
  const [saved, setSaved] = useState<{ userId: string | null; ids: Set<string> }>({ userId: null, ids: new Set() });
  const savedIds = user && saved.userId === user.id ? saved.ids : EMPTY;
  const setSavedIds = useCallback(
    (update: (ids: Set<string>) => Set<string>) =>
      setSaved((current) => ({ userId: current.userId, ids: update(current.ids) })),
    [],
  );
  const [pendingIds, setPendingIds] = useState<Set<string>>(new Set());
  // Synchronous lock per home, so a double tap can't insert or delete twice.
  const busy = useRef(new Set<string>());

  useEffect(() => {
    if (!configured) return;
    const supabase = getBrowserSupabase();

    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user);
      setReady(true);
    });

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // Load this person's role and saved homes whenever who is signed in changes.
  useEffect(() => {
    if (!user) return;
    getBrowserSupabase()
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data }) => setProfileRole({ userId: user.id, role: ((data?.role as Role | undefined) ?? "user") }));
    getBrowserSupabase()
      .from("saved_listings")
      .select("listing_id")
      .then(({ data }) =>
        setSaved({ userId: user.id, ids: new Set((data ?? []).map((row: { listing_id: string }) => row.listing_id)) }),
      );
  }, [user]);

  const toggleSave = useCallback(
    async (listingId: string) => {
      if (!user) {
        // Read the address only when tapped, so this provider never makes a page dynamic.
        const here = window.location.pathname + window.location.search;
        router.push(`/sign-in?next=${encodeURIComponent(here)}`);
        return;
      }
      if (busy.current.has(listingId)) return;
      busy.current.add(listingId);
      setPendingIds((ids) => new Set(ids).add(listingId));

      const wasSaved = savedIds.has(listingId);
      // Update the heart straight away, then undo it if the database says no.
      setSavedIds((ids) => {
        const next = new Set(ids);
        if (wasSaved) next.delete(listingId);
        else next.add(listingId);
        return next;
      });

      const supabase = getBrowserSupabase();
      const { error } = wasSaved
        ? await supabase.from("saved_listings").delete().eq("user_id", user.id).eq("listing_id", listingId)
        : await supabase.from("saved_listings").upsert({ user_id: user.id, listing_id: listingId }, { ignoreDuplicates: true });

      if (error) {
        setSavedIds((ids) => {
          const next = new Set(ids);
          if (wasSaved) next.add(listingId);
          else next.delete(listingId);
          return next;
        });
      }

      busy.current.delete(listingId);
      setPendingIds((ids) => {
        const next = new Set(ids);
        next.delete(listingId);
        return next;
      });
    },
    [user, savedIds, setSavedIds, router],
  );

  // Signed in but role not loaded yet: treat as a buyer, the safe default.
  const role: Role = !user ? "guest" : profileRole?.userId === user.id ? profileRole.role : "user";

  return (
    <AuthContext.Provider value={{ user, role, ready, savedIds, pendingIds, toggleSave }}>{children}</AuthContext.Provider>
  );
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
