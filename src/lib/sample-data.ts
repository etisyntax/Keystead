import { getListing, listings } from "./listings";

/*
  Homepage picks and site navigation.
  The homepage reads from the same 30 listings as the properties pages.
*/

export const featuredResidence = getListing("maitama-house")!;

export const newListings = ["asokoro-garden-terrace", "wuse-2-penthouse", "guzape-hillside-villas"].map(
  (id) => getListing(id)!,
);

export const neighbourhoods = ["Maitama", "Asokoro", "Guzape", "Wuse 2", "Katampe Extension", "Life Camp"];

/* Shared by the header and the mobile menu so the two never drift apart. */
export const mainNav = [
  { label: "Home", href: "/" },
  { label: "Buy", href: "/properties?mode=buy" },
  { label: "Rent", href: "/properties?mode=rent" },
  { label: "New developments", href: "/properties?status=off-plan" },
  { label: "Agents", href: "/agents" },
];

export const totalListings = listings.length;
