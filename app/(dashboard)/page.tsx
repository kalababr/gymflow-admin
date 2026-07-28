import { createClient } from "@/lib/supabase/server";
import { StatCard } from "@/components/ui/stat-card";
import { Badge } from "@/components/ui/badge";
import { Users, QrCode, AlertTriangle, Wallet } from "lucide-react";

export default async function DashboardPage() {
  const supabase = await createClient();

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const in7Days = new Date();
  in7Days.setDate(in7Days.getDate() + 7);

  const [activeMembers, todayCheckins, monthlyPayments, expiringSoon] =
    await Promise.all([
      supabase
        .from("memberships")
        .select("id", { count: "exact", head: true })
        .eq("status", "active"),
      supabase
        .from("attendance")
        .select("id", { count: "exact", head: true })
        .gte("checked_in_at", startOfDay.toISOString()),
      supabase
        .from("payments")
        .select("amount")
        .gte("paid_at", startOfMonth.toISOString()),
      supabase
        .from("memberships")
        .select("id, end_date, status, profiles(full_name)")
        .eq("status", "active")
        .lte("end_date", in7Days.toISOString().split("T")[0])
        .order("end_date", { ascending: true })
        .limit(5),
    ]);

  const revenueThisMonth =
    monthlyPayments.data?.reduce((sum, p) => sum + Number(p.amount), 0) ?? 0;

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-xl font-medium text-text-primary">Dashboard</h1>
        <p className="text-sm text-text-secondary mt-1">
          Overview of today&apos;s gym activity
        </p>
      </div>

      <div className="grid grid-cols-4 gap-4 mb-8">
        <StatCard
          label="Active members"
          value={activeMembers.count ?? 0}
          icon={Users}
        />
        <StatCard
          label="Today's check-ins"
          value={todayCheckins.count ?? 0}
          icon={QrCode}
        />
        <StatCard
          label="Expiring this week"
          value={expiringSoon.data?.length ?? 0}
          icon={AlertTriangle}
        />
        <StatCard
          label="Revenue this month"
          value={`${revenueThisMonth.toLocaleString()} ETB`}
          icon={Wallet}
        />
      </div>

      <div className="bg-surface border border-border rounded-xl">
        <div className="px-5 py-4 border-b border-border">
          <h2 className="text-sm font-medium text-text-primary">
            Memberships expiring soon
          </h2>
        </div>
        {!expiringSoon.data || expiringSoon.data.length === 0 ? (
          <p className="px-5 py-8 text-sm text-text-muted text-center">
            No memberships expiring in the next 7 days.
          </p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-text-secondary border-b border-border">
                <th className="font-normal px-5 py-2.5">Member</th>
                <th className="font-normal px-5 py-2.5">Expires</th>
                <th className="font-normal px-5 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody>
              {expiringSoon.data.map((m) => {
                const profileRaw = m.profiles as
                  | { full_name: string }[]
                  | { full_name: string }
                  | null;
                const fullName = Array.isArray(profileRaw)
                  ? profileRaw[0]?.full_name
                  : profileRaw?.full_name;
                return (
                  <tr
                    key={m.id}
                    className="border-b border-border last:border-0 hover:bg-background/50"
                  >
                    <td className="px-5 py-3 text-text-primary">
                      {fullName ?? "—"}
                    </td>
                    <td className="px-5 py-3 text-text-secondary">
                      {m.end_date}
                    </td>
                    <td className="px-5 py-3">
                      <Badge status="expiring" />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}