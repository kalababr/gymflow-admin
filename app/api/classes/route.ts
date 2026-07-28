import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const { name, trainerId, dayOfWeek, startTime, endTime, capacity } = await request.json();

  if (!name || dayOfWeek === undefined || !startTime || !endTime) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  const { error } = await supabase.from("classes").insert({
    name,
    trainer_id: trainerId || null,
    day_of_week: dayOfWeek,
    start_time: startTime,
    end_time: endTime,
    capacity: capacity || 20,
  });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}