import { createClient } from "@/lib/supabase/server";
import { PaymentsView } from "./payments-view";

export default async function PaymentsPage() {
  const supabase = await createClient();

  const { data: payments } = await supabase
    .from("payments")
    .select("id, amount, method, paid_at, notes, profiles!payments_member_id_fkey(full_name), recorded_by_profile:profiles!payments_recorded_by_fkey(full_name)")
    .order("paid_at", { ascending: false });

  const { data: members } = await supabase
    .from("profiles")
    .select("id, full_name")
    .eq("role", "member")
    .order("full_name");

  return <PaymentsView initialPayments={payments ?? []} members={members ?? []} />;
}