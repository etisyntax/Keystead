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

export type Role = "guest" | "user" | "agent" | "admin";

export type NavItem = { label: string; href: string };

/*
  Each kind of person gets their own menu, built for what they do.
  The header and the mobile menu both read from here.
  Agents are added by the admin, so guests are not offered "List a property".
*/
export const navByRole: Record<Role, { links: NavItem[]; secondary?: NavItem; primary: NavItem }> = {
  guest: {
    links: [
      { label: "Buy", href: "/properties?mode=buy" },
      { label: "Rent", href: "/properties?mode=rent" },
      { label: "New developments", href: "/properties?status=off-plan" },
    ],
    secondary: { label: "Sign in", href: "/sign-in" },
    primary: { label: "Create account", href: "/sign-up" },
  },
  user: {
    links: [
      { label: "Buy", href: "/properties?mode=buy" },
      { label: "Rent", href: "/properties?mode=rent" },
      { label: "New developments", href: "/properties?status=off-plan" },
      { label: "Saved", href: "/account/saved" },
      { label: "Searches", href: "/account/searches" },
    ],
    primary: { label: "My account", href: "/account" },
  },
  agent: {
    links: [
      { label: "Dashboard", href: "/dashboard" },
      { label: "My listings", href: "/dashboard/listings" },
      { label: "Enquiries", href: "/dashboard/enquiries" },
      { label: "View site", href: "/properties" },
    ],
    secondary: { label: "My account", href: "/account/settings" },
    primary: { label: "Add a listing", href: "/dashboard/listings/new" },
  },
  admin: {
    links: [
      { label: "Admin overview", href: "/admin" },
      { label: "Agents", href: "/admin/agents" },
      { label: "Listing reviews", href: "/admin/listings" },
      { label: "Browse site", href: "/properties" },
    ],
    secondary: { label: "My account", href: "/account/settings" },
    primary: { label: "Review queue", href: "/admin/listings" },
  },
};
