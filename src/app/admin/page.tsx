import type { Metadata } from "next";
import { decideApplication } from "@/app/admin/actions";
import { DecisionButtons } from "@/components/admin/decision-buttons";
import { requireAdmin } from "@/lib/supabase/roles";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Agent applications" };

type Application = {
  id: string;
  full_name: string;
  agency: string;
  phone: string;
  licence_number: string | null;
  city: string;
  about: string;
  status: "pending" | "approved" | "rejected";
  created_at: string;
};

/* Admin: approve or reject people who want to list homes. */
export default async function AgentApplicationsPage() {
  await requireAdmin();
  const supabase = await createServerSupabase();
  const { data } = await supabase
    .from("agent_applications")
    .select("id, full_name, agency, phone, licence_number, city, about, status, created_at")
    .order("created_at", { ascending: false });

  const applications = (data ?? []) as Application[];
  const pending = applications.filter((application) => application.status === "pending");
  const decided = applications.filter((application) => application.status !== "pending").slice(0, 10);

  return (
    <div className="flex flex-col gap-16">
      <section className="flex flex-col gap-6">
        <h2 className="font-serif text-[40px] leading-none font-medium">
          Waiting for you <span className="text-muted">({pending.length})</span>
        </h2>
        {pending.length === 0 ? (
          <p className="text-body">No applications waiting. New ones appear here.</p>
        ) : (
          <ul className="flex max-w-[980px] flex-col">
            {pending.map((application) => (
              <li key={application.id} className="flex flex-col gap-5 border-b border-line py-8 first:pt-0">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex flex-col gap-1">
                    <p className="font-serif text-[30px] leading-tight font-medium">{application.full_name}</p>
                    <p className="text-body">
                      {application.agency} · {application.city}
                    </p>
                  </div>
                  <p className="text-sm text-muted">
                    Applied {new Date(application.created_at).toLocaleDateString("en-NG", { day: "numeric", month: "short" })}
                  </p>
                </div>
                <dl className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4 text-sm">
                  <div>
                    <dt className="eyebrow text-[10px] text-muted">Phone</dt>
                    <dd className="mt-1">
                      <a href={`tel:${application.phone}`} className="font-semibold hover:underline">
                        {application.phone}
                      </a>
                    </dd>
                  </div>
                  <div>
                    <dt className="eyebrow text-[10px] text-muted">Licence or registration</dt>
                    <dd className="mt-1 font-semibold">{application.licence_number || "Not given"}</dd>
                  </div>
                </dl>
                {application.about && <p className="max-w-[720px] leading-relaxed text-body">{application.about}</p>}
                <DecisionButtons
                  decide={decideApplication.bind(null, application.id)}
                  approveLabel="Approve agent"
                  rejectLabel="Reject"
                  notePlaceholder="For example: we couldn't verify your licence number. Please check it and apply again."
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      {decided.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="font-serif text-[28px] leading-none font-medium">Recently decided</h2>
          <ul className="max-w-[980px] border-t border-line">
            {decided.map((application) => (
              <li key={application.id} className="flex justify-between gap-4 border-b border-line py-4 text-sm">
                <span>
                  <span className="font-semibold">{application.full_name}</span> · {application.agency}
                </span>
                <span className={application.status === "approved" ? "text-[#24543a]" : "text-[#8a2e12]"}>
                  {application.status === "approved" ? "Approved" : "Rejected"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
