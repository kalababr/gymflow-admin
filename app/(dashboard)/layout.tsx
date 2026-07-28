import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Sidebar } from "@/components/sidebar";
import { ThemeToggle } from "@/components/theme-toggle";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", user.id)
    .single();

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar
        staffName={profile?.full_name ?? "Staff"}
        role={profile?.role ?? "staff"}
      />
      <div className="flex min-w-0 flex-1 flex-col pl-60">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-end gap-3 border-b border-border bg-background/85 px-6 backdrop-blur">
          <ThemeToggle />
        </header>
        <main className="flex-1 p-6">
          <div className="max-w-6xl mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
}