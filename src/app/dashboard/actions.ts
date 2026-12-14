"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { areasByCity, cities, propertyTypes, toSlug } from "@/lib/filters";
import { requireAgent } from "@/lib/supabase/roles";
import { createServerSupabase } from "@/lib/supabase/server";

/*
  Everything an agent changes goes through these Server Actions.
  The database rules still decide what is allowed; these check the
  input first so the agent gets clear messages.
*/

export type ListingFormState = { error?: string; saved?: boolean } | undefined;

const STATUSES = ["For sale", "For rent", "Off plan"] as const;

function readListingForm(formData: FormData) {
  const text = (name: string) => String(formData.get(name) ?? "").trim();
  const int = (name: string) => Number.parseInt(text(name) || "0", 10);

  const status = text("status") as (typeof STATUSES)[number];
  const city = text("city");
  const type = text("type");
  const features = text("features")
    .split(/[,\n]/)
    .map((feature) => feature.trim())
    .filter(Boolean)
    .slice(0, 12);

  return {
    title: text("title"),
    city,
    area: text("area"),
    street: text("street"),
    status,
    mode: status === "For rent" ? "rent" : "buy",
    type,
    bedrooms: type === "land" ? 0 : int("bedrooms"),
    bathrooms: type === "land" ? 0 : int("bathrooms"),
    size_sqm: int("size"),
    price: Number(text("price").replace(/[^\d]/g, "")),
    description: text("description"),
    features,
  };
}

function validate(listing: ReturnType<typeof readListingForm>) {
  if (listing.title.length < 5 || listing.title.length > 120) return "Give the listing a title between 5 and 120 characters.";
  if (!cities.includes(listing.city as (typeof cities)[number])) return "Choose a city.";
  if (!areasByCity[listing.city as (typeof cities)[number]].includes(listing.area)) return "Choose an area in that city.";
  if (listing.street.length < 2) return "Add the street or estate name.";
  if (!STATUSES.includes(listing.status)) return "Choose whether it is for sale, for rent or off plan.";
  if (!propertyTypes.some((option) => option.value === listing.type)) return "Choose a property type.";
  if (listing.type !== "land" && (listing.bedrooms < 1 || listing.bedrooms > 20)) return "Bedrooms should be between 1 and 20.";
  if (listing.bathrooms < 0 || listing.bathrooms > 20) return "Bathrooms should be between 0 and 20.";
  if (listing.size_sqm < 10 || listing.size_sqm > 100000) return "Enter the size in square metres.";
  if (!Number.isFinite(listing.price) || listing.price < 10000) return "Enter the price in naira, numbers only.";
  if (listing.description.length > 3000) return "Keep the description under 3,000 characters.";
  return null;
}

/* Step 1 of a new listing: the details. Saved as a draft, then photos come next. */
export async function createListing(_state: ListingFormState, formData: FormData): Promise<ListingFormState> {
  const { agent } = await requireAgent();
  const listing = readListingForm(formData);
  const problem = validate(listing);
  if (problem) return { error: problem };

  const id = `${toSlug(listing.title).slice(0, 60)}-${crypto.randomUUID().slice(0, 6)}`;
  const supabase = await createServerSupabase();
  const { error } = await supabase
    .from("listings")
    .insert({ ...listing, id, agent_id: agent.id, review_status: "draft", published: false });

  if (error) {
    console.error("createListing failed", error.message);
    return { error: "The listing could not be saved. Please try again." };
  }
  redirect(`/dashboard/listings/${id}/edit?created=1`);
}

export async function updateListing(id: string, _state: ListingFormState, formData: FormData): Promise<ListingFormState> {
  await requireAgent();
  const listing = readListingForm(formData);
  const problem = validate(listing);
  if (problem) return { error: problem };

  const supabase = await createServerSupabase();
  const { error, count } = await supabase.from("listings").update(listing, { count: "exact" }).eq("id", id);
  if (error || count === 0) return { error: "Your changes could not be saved. Please try again." };

  updateTag("listings"); // live listings show the change straight away
  return { saved: true };
}

/* Draft or rejected listing goes to the admin queue. Needs at least one photo. */
export async function submitForReview(id: string) {
  await requireAgent();
  const supabase = await createServerSupabase();

  const { count } = await supabase.from("listing_images").select("id", { count: "exact", head: true }).eq("listing_id", id);
  if (!count) return { error: "Add at least one photo before sending it for approval." };

  const { error } = await supabase.from("listings").update({ review_status: "pending" }).eq("id", id);
  if (error) return { error: "It could not be sent for approval. Please try again." };
  updateTag("agent-listings");
  return { ok: true };
}

export async function setAvailability(id: string, availability: "available" | "sold" | "let") {
  await requireAgent();
  const supabase = await createServerSupabase();
  const { error } = await supabase.from("listings").update({ availability }).eq("id", id);
  if (error) return { error: "That couldn't be updated. Please try again." };
  updateTag("listings");
  return { ok: true };
}

export async function deleteListing(id: string) {
  await requireAgent();
  const supabase = await createServerSupabase();

  // Photos first (storage), then the listing; its image rows go with it.
  const { data: images } = await supabase.from("listing_images").select("path").eq("listing_id", id);
  if (images?.length) await supabase.storage.from("listing-photos").remove(images.map((image) => image.path));

  const { error } = await supabase.from("listings").delete().eq("id", id);
  if (error) return { error: "The listing could not be deleted. Please try again." };
  updateTag("listings");
  redirect("/dashboard/listings?deleted=1");
}

const ENQUIRY_STATUSES = ["new", "replied", "viewing_booked", "closed"] as const;

export async function setEnquiryStatus(id: string, status: (typeof ENQUIRY_STATUSES)[number]) {
  await requireAgent();
  if (!ENQUIRY_STATUSES.includes(status)) return { error: "Unknown status." };
  const supabase = await createServerSupabase();
  const { error } = await supabase.from("enquiries").update({ status }).eq("id", id);
  if (error) return { error: "That couldn't be updated. Please try again." };
  updateTag("agent-enquiries");
  return { ok: true };
}
