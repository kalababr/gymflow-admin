import { createClient } from "@/lib/supabase/server";
import { TrainersView } from "./trainers-view";

export default async function TrainersPage() {
  const supabase = await createClient();

  const { data: trainers } = await supabase
    .from("profiles")
    .select("id, full_name, phone, is_active, trainer_details(specialties)")
    .eq("role", "trainer");

  const withClassCounts = await Promise.all(
    (trainers ?? []).map(async (t) => {
      const { count } = await supabase
        .from("classes")
        .select("id", { count: "exact", head: true })
        .eq("trainer_id", t.id)
        .eq("is_active", true);

      const detailsRaw = t.trainer_details as { specialties: string[] } | { specialties: string[] }[] | null;
      const specialties = Array.isArray(detailsRaw) ? detailsRaw[0]?.specialties : detailsRaw?.specialties;

      return {
        id: t.id,
        name: t.full_name,
        phone: t.phone,
        isActive: t.is_active,
        specialties: specialties ?? [],
        classes: count ?? 0,
      };
    })
  );

  return <TrainersView initialTrainers={withClassCounts} />;
}