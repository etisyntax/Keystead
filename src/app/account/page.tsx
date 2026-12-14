import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ProfileForm } from "@/components/account/profile-form";
import { ListingCard } from "@/components/listing-card";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { signOut } from "@/app/auth/actions";
import { LISTING_COLUMNS, type ListingRow, toListing } from "@/lib/data";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Your account" };

/*
  Private page: profile, saved homes and enquiry history.
  It reads the login cookie, so it renders per request inside Suspense.
*/
export default function AccountPage() {
  return (
    <>
      <div className="bg-ink pb-2">
        <SiteHeader current="Account" />
      </div>
      <main className="min-h-screen">
        <Suspense fallback={<div className="h-[280px] bg-ink" aria-hidden="true" />}>
          <AccountContent />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}

type EnquiryRow = {
  id: string;
  message: string;
  status: "new" | "replied" | "closed";
  created_at: string;
  listing: { id: string; title: string; area: string; city: string } | null;
};

const statusLabel = { new: "Sent", replied: "Agent replied", closed: "Closed" } as const;

async function AccountContent() {
  const supabase = await createServerSupabase();
  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;
  if (!user) redirect("/sign-in?next=/account");

  // Three independent queries, run at the same time.
  const [profileResult, savedResult, enquiriesResult] = await Promise.all([
    supabase.from("profiles").select("full_name, role").eq("id", user.id).maybeSingle(),
    supabase
      .from("saved_listings")
      .select(`created_at, listing:listings (${LISTING_COLUMNS})`)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("enquiries")
      .select("id, message, status, created_at, listing:listings (id, title, area, city)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
  ]);

  const fullName = profileResult.data?.full_name ?? "";
  const firstName = fullName.split(" ")[0] || "there";
  const saved = ((savedResult.data ?? []) as unknown as { listing: ListingRow | null }[])
    .map((row) => row.listing)
    .filter((row): row is ListingRow => row !== null)
    .map(toListing);
  const enquiries = (enquiriesResult.data ?? []) as unknown as EnquiryRow[];

  return (
    <>
      <div className="bg-ink pb-16 text-ivory">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-end justify-between gap-6 px-10 pt-14 max-sm:px-5">
          <div className="flex flex-col gap-4">
            <p className="eyebrow text-champagne">Your account</p>
            <h1 className="font-serif text-[clamp(44px,5.5vw,80px)] leading-[0.95] font-medium">Hello, {firstName}.</h1>
          </div>
          <form action={signOut}>
            <button type="submit" className="rounded-full border border-white/35 px-6 py-3 text-sm font-semibold hover:bg-white/10">
              Sign out
            </button>
          </form>
        </div>
      </div>

      <div className="mx-auto flex max-w-[1360px] flex-col gap-24 px-10 py-16 max-sm:px-5">
        <section aria-labelledby="saved-heading" className="flex flex-col gap-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="saved-heading" className="font-serif text-[40px] leading-none font-medium">
              Saved homes <span className="text-muted">({saved.length})</span>
            </h2>
            <Link href="/properties" className="border-b border-ink-soft pb-1 text-sm font-semibold">
              Browse homes
            </Link>
          </div>
          {saved.length > 0 ? (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,320px),1fr))] gap-8">
              {saved.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          ) : (
            <p className="max-w-[520px] leading-relaxed text-body">
              No saved homes yet. Tap the heart on any home and it will appear here.
            </p>
          )}
        </section>

        <div className="flex flex-wrap gap-16">
          <section aria-labelledby="enquiries-heading" className="flex min-w-0 flex-[2_1_560px] flex-col gap-6">
            <h2 id="enquiries-heading" className="font-serif text-[40px] leading-none font-medium">
              Your enquiries
            </h2>
            {enquiries.length > 0 ? (
              <ul className="border-t border-line">
                {enquiries.map((enquiry) => (
                  <li key={enquiry.id} className="flex flex-col gap-2 border-b border-line py-5">
                    <div className="flex flex-wrap items-baseline justify-between gap-3">
                      {enquiry.listing ? (
                        <Link href={`/properties/${enquiry.listing.id}`} className="font-serif text-2xl font-medium hover:text-bronze">
                          {enquiry.listing.title}
                        </Link>
                      ) : (
                        <span className="font-serif text-2xl font-medium text-muted">Listing removed</span>
                      )}
                      <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-body">
                        {statusLabel[enquiry.status]}
                      </span>
                    </div>
                    <p className="text-sm text-muted">
                      {enquiry.listing ? `${enquiry.listing.area}, ${enquiry.listing.city} · ` : ""}
                      {new Date(enquiry.created_at).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })}
                    </p>
                    <p className="line-clamp-2 leading-relaxed text-body">{enquiry.message}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="leading-relaxed text-body">
                Enquiries you send while signed in show up here, so you can keep track of every viewing.
              </p>
            )}
          </section>

          <section aria-labelledby="profile-heading" className="flex flex-[1_1_320px] flex-col gap-6">
            <h2 id="profile-heading" className="font-serif text-[40px] leading-none font-medium">
              Profile
            </h2>
            <ProfileForm fullName={fullName} email={user.email ?? ""} />
          </section>
        </div>
      </div>
    </>
  );
}
