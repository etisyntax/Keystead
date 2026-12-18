import Link from "next/link";
import { isActive, type WorkspaceLink } from "@/lib/workspace-nav";
import { WorkspaceIcon } from "./workspace-icon";

type Badges = Record<string, number>;

/* Sidebar links. Shared by the live menu and its loading placeholder. */
export function SidebarLinks({ links, pathname, badges = {} }: { links: WorkspaceLink[]; pathname: string | null; badges?: Badges }) {
  return (
    <>
      {links.map((link) => {
        const active = isActive(link, pathname);
        const badge = badges[link.href] ?? 0;
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={`flex h-11 items-center gap-3 rounded-[10px] px-3 text-sm transition-colors ${
              active ? "bg-[#1f2723] font-semibold text-champagne-light" : "font-medium text-[#c9d0cc] hover:bg-[#161c19] hover:text-ivory"
            }`}
          >
            <WorkspaceIcon name={link.icon} />
            {link.label}
            {badge > 0 && (
              <span className="ml-auto flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-champagne px-1.5 text-xs font-bold text-ink">
                {badge}
                <span className="sr-only"> new</span>
              </span>
            )}
          </Link>
        );
      })}
    </>
  );
}

/* Phone bottom bar. The action button can sit raised in the middle. */
export function BottomTabs({
  tabs,
  action,
  centreAction,
  pathname,
  badges = {},
}: {
  tabs: WorkspaceLink[];
  action: WorkspaceLink;
  centreAction?: boolean;
  pathname: string | null;
  badges?: Badges;
}) {
  const items: (WorkspaceLink | "action")[] = centreAction ? [...tabs.slice(0, 2), "action", ...tabs.slice(2)] : tabs;

  return (
    <div className="grid h-full items-center" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
      {items.map((item) => {
        if (item === "action") {
          return (
            <Link
              key="action"
              href={action.href}
              aria-label={action.label}
              className="-mt-5 flex h-[52px] w-[52px] items-center justify-center justify-self-center rounded-full bg-ink text-champagne-light shadow-[0_8px_20px_rgba(14,19,17,0.25)]"
            >
              <WorkspaceIcon name="plus" size={22} />
            </Link>
          );
        }
        const active = isActive(item, pathname);
        const badge = badges[item.href] ?? 0;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`relative flex flex-col items-center gap-1 py-1 text-[11px] ${active ? "font-bold text-ink" : "font-semibold text-muted"}`}
          >
            <WorkspaceIcon name={item.icon} size={22} />
            {item.label}
            {badge > 0 && (
              <span className="absolute -top-1 left-1/2 ml-2 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-bronze px-1 text-[10px] font-bold text-white">
                {badge}
                <span className="sr-only"> new</span>
              </span>
            )}
          </Link>
        );
      })}
    </div>
  );
}
