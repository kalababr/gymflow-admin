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

  const { memberId } = await request.json();

  if (!memberId) {
    return NextResponse.json({ error: "No member specified" }, { status: 400 });
  }

  const { error } = await supabase.from("attendance").insert({
    member_id: memberId,
    checked_in_by: user.id,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}