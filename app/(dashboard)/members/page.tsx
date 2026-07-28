import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { MembersToolbar } from "./members-toolbar";

export default async function MembersPage() {
  const supabase = await createClient();

  const { data: members } = await supabase
    .from("profiles")
    .select(
      "id, full_name, phone, created_at, memberships(status, end_date, membership_plans(name))"
    )
    .eq("role", "member")
    .order("created_at", { ascending: false });

  const { data: plans } = await supabase
    .from("membership_plans")
    .select("id, name, price")
    .eq("is_active", true);

  return (
    <div>
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="text-xl font-medium text-text-primary">Members</h1>
          <p className="text-sm text-text-secondary mt-1">
            {members?.length ?? 0} total members
          </p>
        </div>
      </div>

      <MembersToolbar plans={plans ?? []} />

      <div className="bg-surface border border-border rounded-xl mt-4 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-text-secondary border-b border-border">
              <th className="font-normal px-5 py-2.5">Name</th>
              <th className="font-normal px-5 py-2.5">Phone</th>
              <th className="font-normal px-5 py-2.5">Plan</th>
              <th className="font-normal px-5 py-2.5">Status</th>
              <th className="font-normal px-5 py-2.5">Joined</th>
            </tr>
          </thead>
          <tbody>
            {(!members || members.length === 0) && (
              <tr>
                <td
                  colSpan={5}
                  className="px-5 py-10 text-center text-text-muted"
                >
                  No members yet. Add your first member to get started.
                </td>
              </tr>
            )}
            {members?.map((m) => {
              const membershipRaw = m.memberships?.[0] as
                | { status: string; end_date: string; membership_plans: { name: string }[] | { name: string } }
                | undefined;
              const planName = membershipRaw
                ? Array.isArray(membershipRaw.membership_plans)
                  ? membershipRaw.membership_plans[0]?.name
                  : membershipRaw.membership_plans?.name
                : undefined;
              const membership = membershipRaw
                ? { status: membershipRaw.status, end_date: membershipRaw.end_date, membership_plans: { name: planName } }
                : undefined;
              return (
                <tr
                  key={m.id}
                  className="border-b border-border last:border-0 hover:bg-background/50"
                >
                  <td className="px-5 py-3 text-text-primary font-medium">
                    {m.full_name}
                  </td>
                  <td className="px-5 py-3 text-text-secondary">
                    {m.phone ?? "—"}
                  </td>
                  <td className="px-5 py-3 text-text-secondary">
                    {membership?.membership_plans?.name ?? "—"}
                  </td>
                  <td className="px-5 py-3">
                    <Badge status={membership?.status ?? "inactive"} />
                  </td>
                  <td className="px-5 py-3 text-text-secondary">
                    {new Date(m.created_at).toLocaleDateString()}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}