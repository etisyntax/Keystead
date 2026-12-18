"use client";

import { usePathname } from "next/navigation";
import { pageTitles, type WorkspaceLink } from "@/lib/workspace-nav";
import { BottomTabs, SidebarLinks } from "./nav-links";

/*
  The parts of the frame that depend on the current address.
  They read it in the browser, so the server-rendered frame stays shared.
*/
export function ActiveSidebar({ links, badges }: { links: WorkspaceLink[]; badges?: Record<string, number> }) {
  return <SidebarLinks links={links} pathname={usePathname()} badges={badges} />;
}

export function ActiveTabs(props: {
  tabs: WorkspaceLink[];
  action: WorkspaceLink;
  centreAction?: boolean;
  badges?: Record<string, number>;
}) {
  return <BottomTabs {...props} pathname={usePathname()} />;
}

export function PageTitle() {
  const title = pageTitles[usePathname() ?? ""];
  if (!title) return null;
  return <h1 className="font-serif text-[clamp(34px,4vw,44px)] leading-none font-medium">{title}</h1>;
}
