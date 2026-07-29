import { NextRequest, NextResponse } from "next/server";
import { createClient as createServiceClient } from "@supabase/supabase-js";

const supabaseAdmin = createServiceClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN!;
const APP_URL = process.env.NEXT_PUBLIC_APP_URL!; // e.g. https://your-domain.com

async function sendMessage(chatId: number, text: string, webAppUrl?: string) {
  await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      reply_markup: webAppUrl
        ? { inline_keyboard: [[{ text: "Open GymFlow", web_app: { url: webAppUrl } }]] }
        : undefined,
    }),
  });
}

export async function POST(request: NextRequest) {
  let update;
  try {
    update = await request.json();
  } catch {
    return NextResponse.json({ok: true});
  }
  const message = update.message;

  if (!message?.text?.startsWith("/start")) {
    return NextResponse.json({ ok: true });
  }

  const chatId = message.chat.id;
  const parts = message.text.split(" ");
  const linkCode = parts[1];

  if (!linkCode) {
    await sendMessage(chatId, "Welcome to GymFlow. Ask the front desk for your personal link to get started.");
    return NextResponse.json({ ok: true });
  }

  const { data: profile } = await supabaseAdmin
    .from("profiles")
    .select("id, full_name")
    .eq("telegram_link_code", linkCode.toUpperCase())
    .eq("role", "member")
    .maybeSingle();

  if (!profile) {
    await sendMessage(chatId, "That link code wasn't recognized. Please check with the front desk.");
    return NextResponse.json({ ok: true });
  }

  await supabaseAdmin
    .from("profiles")
    .update({ telegram_id: chatId })
    .eq("id", profile.id);

  await sendMessage(chatId, `Welcome, ${profile.full_name}! Tap below to open your GymFlow account.`, `${APP_URL}/member`);

  return NextResponse.json({ ok: true });
}