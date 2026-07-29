import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const { membershipId } = await request.json();
  if (!membershipId) return NextResponse.json({ error: "Missing membership id" }, { status: 400 });

  const { data: membership, error: fetchError } = await supabase
    .from("memberships")
    .select("end_date, plan_id, membership_plans(duration_days)")
    .eq("id", membershipId)
    .single();

  if (fetchError || !membership) {
    return NextResponse.json({ error: "Membership not found" }, { status: 404 });
  }

  const planRaw = membership.membership_plans as { duration_days: number }[] | { duration_days: number } | null;
  const durationDays = Array.isArray(planRaw) ? planRaw[0]?.duration_days : planRaw?.duration_days;

  const currentEnd = new Date(membership.end_date);
  const today = new Date();
  const base = currentEnd > today ? currentEnd : today; // extend from later of the two
  const newEnd = new Date(base);
  newEnd.setDate(newEnd.getDate() + (durationDays ?? 30));

  const { error } = await supabase
    .from("memberships")
    .update({ end_date: newEnd.toISOString().split("T")[0], status: "active" })
    .eq("id", membershipId);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true, newEndDate: newEnd.toISOString().split("T")[0] });
}