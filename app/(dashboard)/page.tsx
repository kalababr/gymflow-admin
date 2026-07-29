import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { Users, ScanLine, CalendarClock, Banknote, ArrowUpRight } from "lucide-react";
import { CheckinsChart } from "./checkins-chart";
import { RenewButton } from "./renew-button";

const formatETB = (amount: number) =>
  `ETB ${amount.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;

export default async function DashboardPage() {
  const supabase = await createClient();

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);
  const startOfLastMonth = new Date(startOfMonth);
  startOfLastMonth.setMonth(startOfLastMonth.getMonth() - 1);
  const in14Days = new Date();
  in14Days.setDate(in14Days.getDate() + 14);
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const [
    activeMembers,
    newThisMonth,
    todayCheckins,
    monthlyPayments,
    lastMonthPayments,
    expiringSoon,
    recentlyExpired,
    last7DaysAttendance,
  ] = await Promise.all([
    supabase.from("memberships").select("id", { count: "exact", head: true }).eq("status", "active"),
    supabase.from("memberships").select("id", { count: "exact", head: true }).eq("status", "active").gte("start_date", startOfMonth.toISOString().split("T")[0]),
    supabase.from("attendance").select("id", { count: "exact", head: true }).gte("checked_in_at", startOfDay.toISOString()),
    supabase.from("payments").select("amount").gte("paid_at", startOfMonth.toISOString()),
    supabase.from("payments").select("amount").gte("paid_at", startOfLastMonth.toISOString()).lt("paid_at", startOfMonth.toISOString()),
    supabase.from("memberships").select("id, end_date, status, profiles(full_name), membership_plans(name)").eq("status", "active").lte("end_date", in14Days.toISOString().split("T")[0]).order("end_date", { ascending: true }).limit(6),
    supabase.from("memberships").select("id", { count: "exact", head: true }).eq("status", "expired"),
    supabase.from("attendance").select("checked_in_at").gte("checked_in_at", sevenDaysAgo.toISOString()),
  ]);

  const revenueThisMonth = monthlyPayments.data?.reduce((sum, p) => sum + Number(p.amount), 0) ?? 0;
  const revenueLastMonth = lastMonthPayments.data?.reduce((sum, p) => sum + Number(p.amount), 0) ?? 0;
  const revenueDelta = revenueLastMonth > 0
    ? `${(((revenueThisMonth - revenueLastMonth) / revenueLastMonth) * 100).toFixed(1)}% vs last month`
    : "No data for last month yet";

  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const checkinsByDay: Record<string, number> = {};
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    checkinsByDay[dayNames[d.getDay()]] = 0;
  }
  last7DaysAttendance.data?.forEach((row) => {
    const day = dayNames[new Date(row.checked_in_at).getDay()];
    if (day in checkinsByDay) checkinsByDay[day]++;
  });
  const chartData = Object.entries(checkinsByDay).map(([day, checkins]) => ({ day, checkins }));
  const totalCheckins7d = chartData.reduce((sum, d) => sum + d.checkins, 0);

  const stats = [
    { label: "Active Members", value: String(activeMembers.count ?? 0), delta: `+${newThisMonth.count ?? 0} this month`, icon: Users },
    { label: "Today's Check-ins", value: String(todayCheckins.count ?? 0), delta: "Live count", icon: ScanLine },
    {
      label: "Expiring This Week",
      value: String(
        expiringSoon.data?.filter((m) => {
          const days = Math.ceil((new Date(m.end_date).getTime() - Date.now()) / 86400000);
          return days <= 7;
        }).length ?? 0
      ),
      delta: "Needs follow-up",
      icon: CalendarClock,
    },
    { label: "Revenue This Month", value: formatETB(revenueThisMonth), delta: revenueDelta, icon: Banknote },
  ];

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Overview of gym activity</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="gap-0 p-5 shadow-none">
            <div className="flex items-start justify-between">
              <span className="text-xs font-medium text-muted-foreground">{s.label}</span>
              <s.icon className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
            </div>
            <div className="mt-3 text-2xl font-semibold tracking-tight">{s.value}</div>
            <div className="mt-1 text-xs text-muted-foreground">{s.delta}</div>
          </Card>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="gap-0 p-5 shadow-none lg:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold">Check-ins, last 7 days</h2>
              <p className="text-xs text-muted-foreground">Daily gym floor and class entries</p>
            </div>
            <span className="text-xs text-muted-foreground">{totalCheckins7d} total</span>
          </div>
          <div className="mt-6 h-64">
            <CheckinsChart data={chartData} />
          </div>
        </Card>

        <Card className="gap-0 p-5 shadow-none">
          <h2 className="text-sm font-semibold">Quick actions</h2>
          <p className="text-xs text-muted-foreground">Common front-desk tasks</p>
          <div className="mt-4 space-y-2">
            <Button asChild className="w-full justify-between">
              <Link href="/check-in">
                Check in a member <ArrowUpRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" className="w-full justify-between">
              <Link href="/payments">
                Log a payment <ArrowUpRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" className="w-full justify-between">
              <Link href="/members">
                Add a member <ArrowUpRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
          <div className="mt-6 rounded-md border border-border bg-surface p-4">
            <div className="text-xs font-medium text-muted-foreground">Expired, not yet renewed</div>
            <div className="mt-1 text-lg font-semibold">{recentlyExpired.count ?? 0} members</div>
            <div className="mt-1 text-xs text-muted-foreground">Follow up to win them back</div>
          </div>
        </Card>
      </div>

      <Card className="mt-4 gap-0 overflow-hidden p-0 shadow-none">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold">Memberships expiring soon</h2>
            <p className="text-xs text-muted-foreground">Next 14 days</p>
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link href="/members">View all members</Link>
          </Button>
        </div>
        {!expiringSoon.data || expiringSoon.data.length === 0 ? (
          <p className="px-5 py-8 text-sm text-muted-foreground text-center">
            No memberships expiring in the next 14 days.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Member</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>Days left</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {expiringSoon.data.map((m) => {
                const profileRaw = m.profiles as { full_name: string }[] | { full_name: string } | null;
                const fullName = Array.isArray(profileRaw) ? profileRaw[0]?.full_name : profileRaw?.full_name;
                const planRaw = m.membership_plans as { name: string }[] | { name: string } | null;
                const planName = Array.isArray(planRaw) ? planRaw[0]?.name : planRaw?.name;
                const daysLeft = Math.ceil((new Date(m.end_date).getTime() - Date.now()) / 86400000);
                return (
                  <TableRow key={m.id}>
                    <TableCell className="font-medium">{fullName ?? "—"}</TableCell>
                    <TableCell className="text-muted-foreground">{planName ?? "—"}</TableCell>
                    <TableCell>
                      <Badge variant={daysLeft <= 3 ? "destructive" : "secondary"}>
                        {daysLeft} days
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <RenewButton membershipId={m.id} />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}