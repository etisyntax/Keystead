import { getListing, listings } from "./listings";

/*
  Homepage picks and site navigation.
  The homepage reads from the same listings as the properties pages.
*/

export const featuredResidence = getListing("maitama-house")!;

export const newListings = ["ikoyi-bourdillon-apartment", "wuse-2-penthouse", "old-gra-ph-duplex"].map(
  (id) => getListing(id)!,
);

export const neighbourhoods = [
  { area: "Ikoyi", city: "Lagos" },
  { area: "Maitama", city: "Abuja" },
  { area: "Lekki", city: "Lagos" },
  { area: "Asokoro", city: "Abuja" },
  { area: "Old GRA", city: "Port Harcourt" },
  { area: "Independence Layout", city: "Enugu" },
];

/* Shared by the header and the mobile menu so the two never drift apart. */
export const mainNav = [
  { label: "Home", href: "/" },
  { label: "Buy", href: "/properties?mode=buy" },
  { label: "Rent", href: "/properties?mode=rent" },
  { label: "New developments", href: "/properties?status=off-plan" },
  { label: "Agents", href: "/agents" },
];

export const totalListings = listings.length;
