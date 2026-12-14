import type { Metadata } from "next";
import { cancelInvite, removeAgent } from "@/app/admin/actions";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { InviteForm } from "@/components/admin/invite-form";
import { requireAdmin } from "@/lib/supabase/roles";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Agents" };

type Invite = {
  email: string;
  full_name: string;
  agency: string;
  invited_at: string;
  joined_at: string | null;
  agent_id: string | null;
};

type Agent = { id: string; name: string; agency: string; phone: string | null; created_at: string };

const shortDate = (value: string) => new Date(value).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });

/* Admin: agents join by invitation. Add an email, see who has joined, remove access. */
export default async function AgentsPage() {
  await requireAdmin();
  const supabase = await createServerSupabase();
  const [{ data: inviteRows }, { data: agentRows }, { data: listingRows }] = await Promise.all([
    supabase.from("agent_invites").select("email, full_name, agency, invited_at, joined_at, agent_id").order("invited_at", { ascending: false }),
    supabase.from("agents").select("id, name, agency, phone, created_at").not("user_id", "is", null).order("name"),
    supabase.from("listings").select("agent_id").eq("published", true),
  ]);

  const invites = (inviteRows ?? []) as Invite[];
  const waiting = invites.filter((invite) => !invite.joined_at);
  const emailByAgent = new Map(invites.filter((invite) => invite.agent_id).map((invite) => [invite.agent_id, invite.email]));
  const agents = (agentRows ?? []) as Agent[];
  const liveCount = new Map<string, number>();
  for (const row of (listingRows ?? []) as { agent_id: string }[]) {
    liveCount.set(row.agent_id, (liveCount.get(row.agent_id) ?? 0) + 1);
  }

  return (
    <div className="flex flex-col gap-16">
      <section className="flex max-w-[980px] flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h2 className="font-serif text-[40px] leading-none font-medium">Add an agent</h2>
          <p className="max-w-[620px] leading-relaxed text-body">
            Only people you add can list homes. When they sign up with this email, they go straight to their agent dashboard. If
            they already have an account, they become an agent right away.
          </p>
        </div>
        <InviteForm />
      </section>

      <section className="flex max-w-[980px] flex-col gap-4">
        <h2 className="font-serif text-[30px] leading-none font-medium">
          Waiting to join <span className="text-muted">({waiting.length})</span>
        </h2>
        {waiting.length === 0 ? (
          <p className="text-body">Nobody waiting. People you add appear here until they sign up.</p>
        ) : (
          <ul className="border-t border-line">
            {waiting.map((invite) => (
              <li key={invite.email} className="flex flex-wrap items-center justify-between gap-4 border-b border-line py-5">
                <div className="flex min-w-0 flex-col gap-0.5">
                  <p className="font-semibold">
                    {invite.full_name} <span className="font-normal text-body">· {invite.agency}</span>
                  </p>
                  <p className="text-sm break-all text-muted">
                    {invite.email} · added {shortDate(invite.invited_at)}
                  </p>
                </div>
                <ConfirmButton
                  run={cancelInvite.bind(null, invite.email)}
                  label="Cancel invite"
                  confirmText={`${invite.email} won't become an agent when they sign up.`}
                  confirmLabel="Cancel invite"
                  doneText="Invite cancelled."
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex max-w-[980px] flex-col gap-4">
        <h2 className="font-serif text-[30px] leading-none font-medium">
          Agents <span className="text-muted">({agents.length})</span>
        </h2>
        {agents.length === 0 ? (
          <p className="text-body">No agents yet. Once someone you add signs up, they appear here.</p>
        ) : (
          <ul className="border-t border-line">
            {agents.map((agent) => {
              const live = liveCount.get(agent.id) ?? 0;
              return (
                <li key={agent.id} className="flex flex-wrap items-center justify-between gap-4 border-b border-line py-5">
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <p className="font-semibold">
                      {agent.name} <span className="font-normal text-body">· {agent.agency}</span>
                    </p>
                    <p className="text-sm break-all text-muted">
                      {[emailByAgent.get(agent.id), agent.phone, `${live} ${live === 1 ? "home" : "homes"} live`]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                  <ConfirmButton
                    run={removeAgent.bind(null, agent.id)}
                    label="Remove access"
                    confirmText={`${agent.name.split(" ")[0]} goes back to a buyer account and their homes come off the site. Nothing is deleted.`}
                    confirmLabel="Remove agent"
                    doneText="Removed. Their homes are off the site."
                  />
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
