import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const { name, price, durationDays } = await request.json();
  if (!name || !price || !durationDays) {
    return NextResponse.json({ error: "Name, price, and duration are required" }, { status: 400 });
  }

  const { error } = await supabase.from("membership_plans").insert({
    name, price, duration_days: durationDays,
  });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}