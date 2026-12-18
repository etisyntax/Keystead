import { Suspense } from "react";
import { WorkspaceShell, WorkspaceSkeleton } from "@/components/workspace/workspace-shell";
import { requireAdmin } from "@/lib/supabase/roles";
import { createServerSupabase } from "@/lib/supabase/server";
import { workspaces } from "@/lib/workspace-nav";

/* Frame for admin pages. Admins only. */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<WorkspaceSkeleton />}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}

async function AdminShell({ children }: { children: React.ReactNode }) {
  const profile = await requireAdmin();

  // Listings waiting for review, for the badge beside Listing reviews.
  const supabase = await createServerSupabase();
  const { count } = await supabase.from("listings").select("id", { count: "exact", head: true }).eq("review_status", "pending");

  return (
    <WorkspaceShell
      workspace={workspaces.admin}
      identity={{ name: profile.fullName || "Admin", detail: "Keystead admin" }}
      badges={{ "/admin/listings": count ?? 0 }}
    >
      {children}
    </WorkspaceShell>
  );
}
