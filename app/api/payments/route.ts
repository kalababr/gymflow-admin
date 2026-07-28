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

  const { memberId, amount, method, notes } = await request.json();

  if (!memberId || !amount || !method) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  const { data: membership } = await supabase
    .from("memberships")
    .select("id")
    .eq("member_id", memberId)
    .eq("status", "active")
    .maybeSingle();

  const { error } = await supabase.from("payments").insert({
    member_id: memberId,
    membership_id: membership?.id ?? null,
    amount,
    method,
    notes: notes || null,
    recorded_by: user.id,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}