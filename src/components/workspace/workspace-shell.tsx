import Link from "next/link";
import { type ReactNode, Suspense } from "react";
import { signOut } from "@/app/auth/actions";
import type { Workspace } from "@/lib/workspace-nav";
import { ActiveSidebar, ActiveTabs, PageTitle } from "./active-nav";
import { BottomTabs, SidebarLinks } from "./nav-links";
import { WorkspaceIcon } from "./workspace-icon";

type Identity = { name: string; detail: string };

const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "K";

/*
  The frame for every signed-in workspace (agent, admin, buyer).
  Laptop: a dark menu down the left. Phone: a slim top bar and a bottom tab bar.
  Same colours as the public site; laid out like an app, because it is one.
*/
export function WorkspaceShell({
  workspace,
  identity,
  badges = {},
  children,
}: {
  workspace: Workspace;
  identity: Identity;
  badges?: Record<string, number>;
  children: ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-ivory lg:flex">
      <aside className="sticky top-0 hidden h-dvh w-[264px] shrink-0 flex-col gap-7 overflow-y-auto bg-ink px-[18px] py-7 text-ivory lg:flex">
        <Link href="/" className="px-2.5 font-serif text-[30px] leading-none font-semibold tracking-[0.01em]">
          Keystead
        </Link>

        <nav aria-label={`${workspace.name} menu`} className="flex flex-col gap-1">
          <p className="eyebrow mx-2.5 mb-2 text-[11px] text-[#8d9590]">Workspace</p>
          <Suspense fallback={<SidebarLinks links={workspace.nav} pathname={null} badges={badges} />}>
            <ActiveSidebar links={workspace.nav} badges={badges} />
          </Suspense>
        </nav>

        <Link
          href={workspace.action.href}
          className="flex h-[46px] items-center justify-center gap-2 rounded-xl bg-champagne text-sm font-bold text-ink transition-colors hover:bg-champagne-light"
        >
          <WorkspaceIcon name={workspace.action.icon} size={16} />
          {workspace.action.label}
        </Link>

        <div className="mt-auto flex flex-col gap-1 border-t border-night-line pt-4">
          {workspace.footer.map((link) => (
            <Link key={link.href} href={link.href} className="flex h-10 items-center gap-3 rounded-[10px] px-3 text-sm text-[#c9d0cc] hover:text-ivory">
              <WorkspaceIcon name={link.icon} />
              {link.label}
            </Link>
          ))}
          <div className="flex items-center gap-3 px-2.5 pt-3">
            <span className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full bg-night-line text-sm font-bold text-champagne-light">
              {initials(identity.name)}
            </span>
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-sm font-semibold">{identity.name}</span>
              <span className="truncate text-xs text-[#8d9590]">{identity.detail}</span>
            </div>
            <form action={signOut}>
              <button type="submit" className="rounded-lg px-2 py-1.5 text-xs font-semibold text-[#c9d0cc] hover:bg-[#161c19] hover:text-ivory">
                Sign out
              </button>
            </form>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-[60px] items-center justify-between bg-ink px-[18px] text-ivory lg:hidden">
          <Link href="/" className="font-serif text-[26px] leading-none font-semibold">
            Keystead
          </Link>
          <Link
            href="/account/settings"
            aria-label={`Account settings for ${identity.name}`}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-night-line text-[13px] font-bold text-champagne-light"
          >
            {initials(identity.name)}
          </Link>
        </header>

        <main className="mx-auto flex w-full max-w-[1240px] flex-1 flex-col gap-8 px-10 pt-9 pb-16 max-lg:pb-32 max-sm:px-[18px] max-sm:pt-6">
          <Suspense fallback={null}>
            <PageTitle />
          </Suspense>
          <Suspense fallback={<div className="h-64 animate-pulse rounded-3xl bg-sand/50" aria-hidden="true" />}>{children}</Suspense>
        </main>
      </div>

      <nav
        aria-label={`${workspace.name} menu`}
        className="fixed inset-x-0 bottom-0 z-30 h-[74px] border-t border-[#e3dccf] bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <Suspense
          fallback={
            <BottomTabs tabs={workspace.tabs} action={workspace.action} centreAction={workspace.centreAction} pathname={null} badges={badges} />
          }
        >
          <ActiveTabs tabs={workspace.tabs} action={workspace.action} centreAction={workspace.centreAction} badges={badges} />
        </Suspense>
      </nav>
    </div>
  );
}

/* Shown for a moment while the signed-in person is looked up. */
export function WorkspaceSkeleton() {
  return (
    <div className="min-h-dvh bg-ivory lg:flex" aria-hidden="true">
      <div className="hidden h-dvh w-[264px] shrink-0 bg-ink lg:block" />
      <div className="h-[60px] bg-ink lg:hidden" />
      <div className="mx-auto w-full max-w-[1240px] px-10 pt-9 max-sm:px-[18px]">
        <div className="h-64 animate-pulse rounded-3xl bg-sand/50" />
      </div>
    </div>
  );
}
