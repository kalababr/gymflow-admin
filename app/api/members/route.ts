import { NextRequest, NextResponse } from "next/server";
import { createClient as createServiceClient } from "@supabase/supabase-js";
import { createClient as createServerClient } from "@/lib/supabase/server";

// This route uses the SERVICE ROLE key, which bypasses RLS.
// It must only ever run on the server (never expose this key to the browser).
const supabaseAdmin = createServiceClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(request: NextRequest) {
  // 1. Confirm the person calling this is actually staff/owner
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { data: callerProfile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (callerProfile?.role !== "staff" && callerProfile?.role !== "owner") {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  // 2. Create the new member
  const { fullName, phone, planId, startDate } = await request.json();

  if (!fullName || !planId || !startDate) {
    return NextResponse.json(
      { error: "Missing required fields" },
      { status: 400 }
    );
  }

  // Generate a placeholder email since members log in via phone/staff-assisted flow.
  // Swap this for real email/phone auth once you decide on the mobile app's login method.
  const placeholderEmail = `member-${Date.now()}@gymflow.local`;
  const tempPassword = Math.random().toString(36).slice(-10);

  const { data: authUser, error: authError } =
    await supabaseAdmin.auth.admin.createUser({
      email: placeholderEmail,
      password: tempPassword,
      email_confirm: true,
    });

  if (authError || !authUser.user) {
    return NextResponse.json(
      { error: authError?.message ?? "Failed to create account" },
      { status: 500 }
    );
  }

  const { error: profileError } = await supabaseAdmin
    .from("profiles")
    .update({ full_name: fullName, phone, role: "member" })
    .eq("id", authUser.user.id);

  if (profileError) {
    return NextResponse.json({ error: profileError.message }, { status: 500 });
  }

  const { data: plan } = await supabaseAdmin
    .from("membership_plans")
    .select("duration_days")
    .eq("id", planId)
    .single();

  const start = new Date(startDate);
  const end = new Date(start);
  end.setDate(end.getDate() + (plan?.duration_days ?? 30));

  const { error: membershipError } = await supabaseAdmin
    .from("memberships")
    .insert({
      member_id: authUser.user.id,
      plan_id: planId,
      start_date: startDate,
      end_date: end.toISOString().split("T")[0],
      status: "active",
    });

  if (membershipError) {
    return NextResponse.json(
      { error: membershipError.message },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true, memberId: authUser.user.id });
}