import { redirect } from "next/navigation";
import { Suspense } from "react";
import { WorkspaceShell, WorkspaceSkeleton } from "@/components/workspace/workspace-shell";
import { getCurrentProfile } from "@/lib/supabase/server";
import { workspaces } from "@/lib/workspace-nav";

/*
  Frame for account pages. Buyers get the buyer menu; agents and admins
  reach Settings from their own menu, so they keep their own frame here.
*/
export default function AccountLayout({ children }: LayoutProps<"/account">) {
  return (
    <Suspense fallback={<WorkspaceSkeleton />}>
      <AccountShell>{children}</AccountShell>
    </Suspense>
  );
}

async function AccountShell({ children }: { children: React.ReactNode }) {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/sign-in?next=/account");

  const workspace = profile.role === "agent" ? workspaces.agent : profile.role === "admin" ? workspaces.admin : workspaces.buyer;
  const detail = profile.role === "agent" ? "Keystead agent" : profile.role === "admin" ? "Keystead admin" : profile.user.email ?? "";

  return (
    <WorkspaceShell workspace={workspace} identity={{ name: profile.fullName || "Your account", detail }}>
      {children}
    </WorkspaceShell>
  );
}
