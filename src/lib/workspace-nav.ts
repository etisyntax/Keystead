/*
  Menus for the signed-in workspaces. Each role gets its own:
  agents manage homes, admins keep the standard, buyers find homes.
  The sidebar (laptop) and bottom bar (phone) both read from here.
*/

export type IconName =
  | "overview"
  | "home"
  | "inbox"
  | "plus"
  | "heart"
  | "search"
  | "clock"
  | "user"
  | "settings"
  | "external"
  | "people"
  | "check";

export type WorkspaceLink = { href: string; label: string; icon: IconName; exact?: boolean };

export type Workspace = {
  name: string;
  nav: WorkspaceLink[];
  action: WorkspaceLink;
  footer: WorkspaceLink[];
  /* Phone bottom bar. When centreAction is set, the action sits raised in the middle. */
  tabs: WorkspaceLink[];
  centreAction?: boolean;
};

export type WorkspaceKey = "agent" | "admin" | "buyer";

export const workspaces: Record<WorkspaceKey, Workspace> = {
  agent: {
    name: "Agent",
    nav: [
      { href: "/dashboard", label: "Overview", icon: "overview", exact: true },
      { href: "/dashboard/listings", label: "My listings", icon: "home" },
      { href: "/dashboard/enquiries", label: "Enquiries", icon: "inbox" },
    ],
    action: { href: "/dashboard/listings/new", label: "Add a listing", icon: "plus" },
    footer: [
      { href: "/properties", label: "View site", icon: "external" },
      { href: "/account/settings", label: "Settings", icon: "settings" },
    ],
    tabs: [
      { href: "/dashboard", label: "Overview", icon: "overview", exact: true },
      { href: "/dashboard/listings", label: "Listings", icon: "home" },
      { href: "/dashboard/enquiries", label: "Enquiries", icon: "inbox" },
      { href: "/account/settings", label: "Account", icon: "user" },
    ],
    centreAction: true,
  },
  admin: {
    name: "Admin",
    nav: [
      { href: "/admin", label: "Overview", icon: "overview", exact: true },
      { href: "/admin/listings", label: "Listing reviews", icon: "check" },
      { href: "/admin/agents", label: "Agents", icon: "people" },
      { href: "/admin/users", label: "Members", icon: "user" },
      { href: "/admin/enquiries", label: "Enquiries", icon: "inbox" },
    ],
    action: { href: "/admin/listings", label: "Review queue", icon: "check" },
    footer: [
      { href: "/properties", label: "View site", icon: "external" },
      { href: "/account/settings", label: "Settings", icon: "settings" },
    ],
    tabs: [
      { href: "/admin", label: "Overview", icon: "overview", exact: true },
      { href: "/admin/listings", label: "Reviews", icon: "check" },
      { href: "/admin/agents", label: "Agents", icon: "people" },
      { href: "/admin/enquiries", label: "Enquiries", icon: "inbox" },
      { href: "/account/settings", label: "Account", icon: "user" },
    ],
  },
  buyer: {
    name: "Buyer",
    nav: [
      { href: "/account", label: "Homes", icon: "home", exact: true },
      { href: "/account/saved", label: "Saved homes", icon: "heart" },
      { href: "/account/searches", label: "Saved searches", icon: "search" },
      { href: "/account/enquiries", label: "Enquiries", icon: "inbox" },
      { href: "/account/recent", label: "Recently viewed", icon: "clock" },
    ],
    action: { href: "/properties", label: "Browse all homes", icon: "search" },
    footer: [{ href: "/account/settings", label: "Settings", icon: "settings" }],
    tabs: [
      { href: "/account", label: "Homes", icon: "home", exact: true },
      { href: "/account/saved", label: "Saved", icon: "heart" },
      { href: "/account/enquiries", label: "Enquiries", icon: "inbox" },
      { href: "/account/settings", label: "Account", icon: "user" },
    ],
  },
};

/* Page titles shown by the frame. Pages with their own heading are left out. */
export const pageTitles: Record<string, string> = {
  "/dashboard/listings": "My listings",
  "/dashboard/enquiries": "Enquiries",
  "/admin/agents": "Agents",
  "/admin/users": "Members",
  "/admin/enquiries": "All enquiries",
  "/admin/listings": "Listing reviews",
  "/account/saved": "Saved homes",
  "/account/searches": "Saved searches",
  "/account/enquiries": "Your enquiries",
  "/account/recent": "Recently viewed",
  "/account/settings": "Settings",
};

export function isActive(link: WorkspaceLink, pathname: string | null) {
  if (!pathname) return false;
  return link.exact ? pathname === link.href : pathname === link.href || pathname.startsWith(`${link.href}/`);
}
