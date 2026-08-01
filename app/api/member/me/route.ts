import { NextRequest, NextResponse } from "next/server";
import { createClient as createServiceClient } from "@supabase/supabase-js";
import { verifyTelegramInitData } from "@/lib/telegram/verify";

const supabaseAdmin = createServiceClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(request: NextRequest) {
  const { initData } = await request.json();

  const verified = verifyTelegramInitData(initData);
  if (!verified) {
    return NextResponse.json({ error: "Could not verify Telegram identity" }, { status: 401 });
  }

  const { data: profile, error } = await supabaseAdmin
    .from("profiles")
    .select("id, full_name, qr_code, memberships(status, end_date, membership_plans(name))")
    .eq("telegram_id", verified.telegramId)
    .eq("role", "member")
    .maybeSingle();

  if (error || !profile) {
    return NextResponse.json({ error: "No linked member account found" }, { status: 404 });
  }

  return NextResponse.json({ profile });
}