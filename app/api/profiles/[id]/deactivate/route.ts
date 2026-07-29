import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const { data: callerProfile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (callerProfile?.role !== "owner") {
    return NextResponse.json({ error: "Only the owner can do this" }, { status: 403 });
  }

  const { id } = await params;
  const { isActive } = await request.json();

  const { data: target } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", id)
    .single();

  if (target?.role === "owner") {
    return NextResponse.json({ error: "Cannot deactivate the owner account" }, { status: 400 });
  }

  const { error } = await supabase
    .from("profiles")
    .update({ is_active: isActive })
    .eq("id", id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}