/*
  Temporary content for the homepage.
  This file goes away once listings come from Supabase; the shapes below
  are a first draft of what the database tables will need.
*/

export type ListingStatus = "For sale" | "For rent" | "Off plan";

export type Listing = {
  id: string;
  title: string;
  area: string;
  status: ListingStatus;
  bedrooms: number;
  floorArea: number; // square metres
  priceLabel: string;
};

export const featuredResidence = {
  id: "maitama-house",
  name: "The Maitama House",
  area: "Maitama",
  summary:
    "A five bedroom detached home on a quiet close, with a pool, staff quarters and a garden that wraps the ground floor.",
  bedrooms: 5,
  bathrooms: 6,
  floorArea: 620,
  priceLabel: "₦[PRICE]",
};

export const newListings: Listing[] = [
  {
    id: "asokoro-garden-terrace",
    title: "Garden terrace on Yakubu Gowon Crescent",
    area: "Asokoro",
    status: "For sale",
    bedrooms: 4,
    floorArea: 340,
    priceLabel: "₦[PRICE]",
  },
  {
    id: "wuse-2-penthouse",
    title: "Serviced penthouse with city views",
    area: "Wuse 2",
    status: "For rent",
    bedrooms: 3,
    floorArea: 210,
    priceLabel: "₦[PRICE] per year",
  },
  {
    id: "guzape-hillside-villas",
    title: "Hillside villas, completing next year",
    area: "Guzape",
    status: "Off plan",
    bedrooms: 5,
    floorArea: 480,
    priceLabel: "From ₦[PRICE]",
  },
];

export const neighbourhoods = [
  "Maitama",
  "Asokoro",
  "Guzape",
  "Wuse 2",
  "Katampe Extension",
  "Life Camp",
];

/* Shared by the header and the mobile menu so the two never drift apart. */
export const mainNav = [
  { label: "Home", href: "/" },
  { label: "Buy", href: "/properties?mode=buy" },
  { label: "Rent", href: "/properties?mode=rent" },
  { label: "New developments", href: "/properties?status=off-plan" },
  { label: "Agents", href: "/agents" },
];

export const toSlug = (value: string) =>
  value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
