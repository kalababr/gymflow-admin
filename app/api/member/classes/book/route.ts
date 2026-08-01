import { NextRequest, NextResponse } from "next/server";
import { createClient as createServiceClient } from "@supabase/supabase-js";
import { verifyTelegramInitData } from "@/lib/telegram/verify";

const supabaseAdmin = createServiceClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(request: NextRequest) {
  const { initData, classId, classDate } = await request.json();
  const verified = verifyTelegramInitData(initData);
  if (!verified) {
    return NextResponse.json({ error: "Could not verify Telegram identity" }, { status: 401 });
  }

  const { data: member } = await supabaseAdmin
    .from("profiles")
    .select("id, memberships(status)")
    .eq("telegram_id", verified.telegramId)
    .eq("role", "member")
    .maybeSingle();

  if (!member) {
    return NextResponse.json({ error: "No linked member account found" }, { status: 404 });
  }

  const membershipRaw = member.memberships as { status: string }[] | { status: string } | null;
  const status = Array.isArray(membershipRaw) ? membershipRaw[0]?.status : membershipRaw?.status;
  if (status !== "active") {
    return NextResponse.json({ error: "Your membership isn't active" }, { status: 403 });
  }

  const { data: cls } = await supabaseAdmin
    .from("classes")
    .select("capacity")
    .eq("id", classId)
    .single();

  const { count } = await supabaseAdmin
    .from("bookings")
    .select("id", { count: "exact", head: true })
    .eq("class_id", classId)
    .eq("class_date", classDate)
    .eq("status", "booked");

  if (cls && (count ?? 0) >= cls.capacity) {
    return NextResponse.json({ error: "This class is full" }, { status: 409 });
  }

  const { error } = await supabaseAdmin.from("bookings").insert({
    class_id: classId,
    member_id: member.id,
    class_date: classDate,
    status: "booked",
  });

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json({ error: "You already have a booking for this class" }, { status: 409 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}