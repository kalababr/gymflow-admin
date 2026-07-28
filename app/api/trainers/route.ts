import { NextRequest, NextResponse } from "next/server";
import { createClient as createServiceClient } from "@supabase/supabase-js";
import { createClient as createServerClient } from "@/lib/supabase/server";

const supabaseAdmin = createServiceClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(request: NextRequest) {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const { data: callerProfile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (callerProfile?.role !== "staff" && callerProfile?.role !== "owner") {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  const { fullName, specialties, phone, email } = await request.json();

  if (!fullName || !email) {
    return NextResponse.json({ error: "Full name and email are required" }, { status: 400 });
  }

  const tempPassword = Math.random().toString(36).slice(-10);

  const { data: authUser, error: authError } = await supabaseAdmin.auth.admin.createUser({
    email,
    password: tempPassword,
    email_confirm: true,
  });

  if (authError || !authUser.user) {
    return NextResponse.json({ error: authError?.message ?? "Failed to create account" }, { status: 500 });
  }

  const { error: profileError } = await supabaseAdmin
    .from("profiles")
    .update({ full_name: fullName, phone, role: "trainer" })
    .eq("id", authUser.user.id);

  if (profileError) return NextResponse.json({ error: profileError.message }, { status: 500 });

  const specialtiesArray = specialties
    ? specialties.split(",").map((s: string) => s.trim()).filter(Boolean)
    : [];

  const { error: detailsError } = await supabaseAdmin
    .from("trainer_details")
    .insert({ id: authUser.user.id, specialties: specialtiesArray });

  if (detailsError) return NextResponse.json({ error: detailsError.message }, { status: 500 });

  return NextResponse.json({ success: true });
}