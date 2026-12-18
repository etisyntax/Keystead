import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/account/empty-state";
import { getMembers, type Member } from "@/lib/admin-data";
import { initials, shortDate, timeAgo } from "@/lib/dates";
import { requireAdmin } from "@/lib/supabase/roles";

export const metadata: Metadata = { title: "Members" };

const filters = [
  { value: "all", label: "Everyone" },
  { value: "user", label: "Buyers" },
  { value: "agent", label: "Agents" },
  { value: "admin", label: "Admins" },
] as const;

const roleBadge: Record<Member["role"], { label: string; className: string }> = {
  user: { label: "Buyer", className: "bg-ivory text-body" },
  agent: { label: "Agent", className: "bg-[#f4ead8] text-bronze" },
  admin: { label: "Admin", className: "bg-ink text-ivory" },
};

/* Everyone with an account: who they are, when they joined, how active they are. */
export default async function MembersPage({ searchParams }: PageProps<"/admin/users">) {
  await requireAdmin();
  const [members, params] = await Promise.all([getMembers(), searchParams]);
  const show = typeof params.role === "string" && filters.some((filter) => filter.value === params.role) ? params.role : "all";
  const shown = show === "all" ? members : members.filter((member) => member.role === show);
  const now = new Date();

  return (
    <div className="flex flex-col gap-5">
      <nav aria-label="Filter members" className="-mx-1 flex gap-2 overflow-x-auto px-1">
        {filters.map((filter) => {
          const count = filter.value === "all" ? members.length : members.filter((member) => member.role === filter.value).length;
          const active = show === filter.value;
          return (
            <Link
              key={filter.value}
              href={filter.value === "all" ? "/admin/users" : `/admin/users?role=${filter.value}`}
              aria-current={active ? "page" : undefined}
              className={`flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-semibold ${
                active ? "bg-ink text-ivory" : "border border-line bg-white text-body hover:border-ink-soft"
              }`}
            >
              {filter.label}
              <span className={active ? "text-champagne-light" : "text-muted"}>{count}</span>
            </Link>
          );
        })}
      </nav>

      {shown.length === 0 ? (
        <EmptyState title="Nobody here yet" text="Members appear here as soon as they create an account." />
      ) : (
        <ul className="panel flex flex-col px-6 max-sm:px-4">
          {shown.map((member) => {
            const badge = roleBadge[member.role];
            return (
              <li key={member.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#efe9de] py-4 first:border-t-0">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#f3eadb] text-sm font-bold text-bronze">
                  {initials(member.full_name || member.email)}
                </span>
                <span className="flex min-w-0 flex-[1_1_220px] flex-col gap-0.5">
                  <span className="flex flex-wrap items-center gap-2 text-[15px] font-semibold">
                    {member.full_name || "No name yet"}
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${badge.className}`}>{badge.label}</span>
                  </span>
                  <span className="truncate text-[13px] text-muted">
                    {member.email}
                    {member.agency && ` · ${member.agency}`}
                  </span>
                </span>
                <span className="flex gap-5 text-xs text-muted max-sm:w-full max-sm:pl-14">
                  <span>Joined {shortDate(member.created_at)}</span>
                  <span>{member.last_sign_in_at ? `Seen ${timeAgo(member.last_sign_in_at, now)}` : "Never signed in"}</span>
                  {member.role === "user" && (
                    <span>
                      {member.saves} saved · {member.enquiries} {member.enquiries === 1 ? "enquiry" : "enquiries"}
                    </span>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      )}

      <p className="text-sm text-body">
        To make someone an agent, add their email on the{" "}
        <Link href="/admin/agents" className="font-semibold text-bronze hover:underline">
          Agents
        </Link>{" "}
        page.
      </p>
    </div>
  );
}
