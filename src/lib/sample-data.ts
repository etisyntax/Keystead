/*
  Homepage picks and site navigation.
  The listings themselves come from the database (see lib/data.ts);
  these are just the ids the homepage features.
*/

export const featuredResidenceId = "maitama-house";

export const newListingIds = ["ikoyi-bourdillon-apartment", "wuse-2-penthouse", "old-gra-ph-duplex"];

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
