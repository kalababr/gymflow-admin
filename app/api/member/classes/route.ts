import { NextRequest, NextResponse } from "next/server";
import { createClient as createServiceClient } from "@supabase/supabase-js";
import { verifyTelegramInitData } from "@/lib/telegram/verify";

const supabaseAdmin = createServiceClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function nextDateForDay(dayOfWeek: number) {
  const today = new Date();
  const diff = (dayOfWeek - today.getDay() + 7) % 7;
  const result = new Date(today);
  result.setDate(today.getDate() + diff);
  return result.toISOString().split("T")[0];
}

export async function POST(request: NextRequest) {
  const { initData } = await request.json();
  const verified = verifyTelegramInitData(initData);
  if (!verified) {
    return NextResponse.json({ error: "Could not verify Telegram identity" }, { status: 401 });
  }

  const { data: member } = await supabaseAdmin
    .from("profiles")
    .select("id")
    .eq("telegram_id", verified.telegramId)
    .eq("role", "member")
    .maybeSingle();

  if (!member) {
    return NextResponse.json({ error: "No linked member account found" }, { status: 404 });
  }

  const { data: classes } = await supabaseAdmin
    .from("classes")
    .select("id, name, day_of_week, start_time, end_time, capacity, profiles(full_name)")
    .eq("is_active", true);

  const withStatus = await Promise.all(
    (classes ?? []).map(async (c) => {
      const classDate = nextDateForDay(c.day_of_week);

      const { data: bookings } = await supabaseAdmin
        .from("bookings")
        .select("id, member_id")
        .eq("class_id", c.id)
        .eq("class_date", classDate)
        .eq("status", "booked");

      const trainerRaw = c.profiles as { full_name: string }[] | { full_name: string } | null;
      const trainerName = Array.isArray(trainerRaw) ? trainerRaw[0]?.full_name : trainerRaw?.full_name;
      const myBooking = bookings?.find((b) => b.member_id === member.id);

      return {
        id: c.id,
        name: c.name,
        day: DAY_NAMES[c.day_of_week],
        classDate,
        start: c.start_time,
        end: c.end_time,
        capacity: c.capacity,
        trainer: trainerName ?? "Unassigned",
        booked: bookings?.length ?? 0,
        myBookingId: myBooking?.id ?? null,
      };
    })
  );

  return NextResponse.json({ classes: withStatus });
}