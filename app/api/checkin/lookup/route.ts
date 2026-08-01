import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { qrCode } = await request.json();

  if (!qrCode) {
    return NextResponse.json({ error: "No code provided" }, { status: 400 });
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select(
      "id, full_name, phone, memberships(status, end_date, membership_plans(name))"
    )
    .eq("qr_code", qrCode)
    .eq("role", "member")
    .single();

  if (error || !profile) {
    return NextResponse.json(
      { error: "No member found with this code" },
      { status: 404 }
    );
  }

  return NextResponse.json({ profile });
}