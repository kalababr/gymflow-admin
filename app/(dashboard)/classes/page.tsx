import { createClient } from "@/lib/supabase/server";
import { ClassesView } from "./classes-view";

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function nextDateForDay(dayOfWeek: number) {
  const today = new Date();
  const diff = (dayOfWeek - today.getDay() + 7) % 7;
  const result = new Date(today);
  result.setDate(today.getDate() + diff);
  return result.toISOString().split("T")[0];
}

export default async function ClassesPage() {
  const supabase = await createClient();

  const [{ data: classes }, { data: trainers }] = await Promise.all([
    supabase
      .from("classes")
      .select("id, name, day_of_week, start_time, end_time, capacity, profiles(full_name)")
      .eq("is_active", true),
    supabase
      .from("profiles")
      .select("id, full_name")
      .eq("role", "trainer")
      .eq("is_active", true),
  ]);

  const withCounts = await Promise.all(
    (classes ?? []).map(async (c) => {
      const classDate = nextDateForDay(c.day_of_week);
      const { data: bookings } = await supabase
        .from("bookings")
        .select("member_id, profiles(full_name)")
        .eq("class_id", c.id)
        .eq("class_date", classDate)
        .eq("status", "booked");

      const trainerRaw = c.profiles as { full_name: string }[] | { full_name: string } | null;
      const trainerName = Array.isArray(trainerRaw) ? trainerRaw[0]?.full_name : trainerRaw?.full_name;

      return {
        id: c.id,
        name: c.name,
        day: DAY_NAMES[c.day_of_week],
        start: c.start_time,
        end: c.end_time,
        capacity: c.capacity,
        trainer: trainerName ?? "Unassigned",
        booked: bookings?.length ?? 0,
        members: (bookings ?? []).map((b) => {
          const p = b.profiles as { full_name: string }[] | { full_name: string } | null;
          return Array.isArray(p) ? p[0]?.full_name ?? "—" : p?.full_name ?? "—";
        }),
      };
    })
  );

  return <ClassesView initialClasses={withCounts} trainers={trainers ?? []} />;
}