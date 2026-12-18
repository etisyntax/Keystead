import { Suspense } from "react";
import { WorkspaceShell, WorkspaceSkeleton } from "@/components/workspace/workspace-shell";
import { requireAgent } from "@/lib/supabase/roles";
import { createServerSupabase } from "@/lib/supabase/server";
import { workspaces } from "@/lib/workspace-nav";

/* Frame for every agent page. Agents only. */
export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <Suspense fallback={<WorkspaceSkeleton />}>
      <AgentShell>{children}</AgentShell>
    </Suspense>
  );
}

async function AgentShell({ children }: { children: React.ReactNode }) {
  const { agent } = await requireAgent();

  // New enquiries, for the badge beside Enquiries.
  const supabase = await createServerSupabase();
  const { count } = await supabase
    .from("enquiries")
    .select("id, listing:listings!inner (agent_id)", { count: "exact", head: true })
    .eq("status", "new")
    .eq("listing.agent_id", agent.id);

  return (
    <WorkspaceShell
      workspace={workspaces.agent}
      identity={{ name: agent.name, detail: agent.agency }}
      badges={{ "/dashboard/enquiries": count ?? 0 }}
    >
      {children}
    </WorkspaceShell>
  );
}
