import { createClient } from "@/lib/supabase/server";
import { CheckInView } from "./check-in-view";

export default async function CheckInPage() {
  const supabase = await createClient();

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const [todayCount, recent] = await Promise.all([
    supabase
      .from("attendance")
      .select("id", { count: "exact", head: true })
      .gte("checked_in_at", startOfDay.toISOString()),
    supabase
      .from("attendance")
      .select("id, checked_in_at, profiles(full_name)")
      .order("checked_in_at", { ascending: false })
      .limit(8),
  ]);

  const initialRecent = (recent.data ?? []).map((r) => {
    const p = r.profiles as { full_name: string }[] | { full_name: string } | null;
    return {
      id: r.id,
      name: Array.isArray(p) ? p[0]?.full_name ?? "—" : p?.full_name ?? "—",
      time: new Date(r.checked_in_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
  });

  return <CheckInView todayCount={todayCount.count ?? 0} initialRecent={initialRecent} />;
}