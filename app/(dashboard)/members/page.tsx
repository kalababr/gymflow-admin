import { createClient } from "@/lib/supabase/server";
import { MembersView } from "./members-view";

export default async function MembersPage() {
  const supabase = await createClient();

  const { data: members } = await supabase
    .from("profiles")
    .select(
      "id, full_name, phone, created_at, telegram_id, telegram_link_code, memberships(status, end_date, start_date, membership_plans(name))"
    )
    .eq("role", "member")
    .order("created_at", { ascending: false });

  const { data: plans } = await supabase
    .from("membership_plans")
    .select("id, name, price, duration_days")
    .eq("is_active", true);

  return <MembersView initialMembers={members ?? []} plans={plans ?? []} />;
}