import { NextRequest, NextResponse } from "next/server";
import { createClient as createServiceClient } from "@supabase/supabase-js";
import { verifyTelegramInitData } from "@/lib/telegram/verify";

const supabaseAdmin = createServiceClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(request: NextRequest) {
  const { initData, bookingId } = await request.json();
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

  const { error } = await supabaseAdmin
    .from("bookings")
    .update({ status: "cancelled" })
    .eq("id", bookingId)
    .eq("member_id", member.id); // ensures a member can only cancel their own booking

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}