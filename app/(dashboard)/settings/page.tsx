import { createClient } from "@/lib/supabase/server";
import { SettingsView } from "./settings-view";

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const [{ data: plans }, { data: staff }, { data: currentProfile }] = await Promise.all([
    supabase.from("membership_plans").select("id, name, price, duration_days, is_active").order("price"),
    supabase.from("profiles").select("id, full_name, role, is_active").in("role", ["owner", "staff"]),
    supabase.from("profiles").select("role").eq("id", user!.id).single(),
  ]);

  return (
    <SettingsView
      initialPlans={plans ?? []}
      initialStaff={staff ?? []}
      isOwner={currentProfile?.role === "owner"}
      currentUserId={user!.id}
    />
  );
}