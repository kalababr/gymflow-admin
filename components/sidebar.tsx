"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  LayoutDashboard,
  Users,
  QrCode,
  Wallet,
  CalendarDays,
  UserCog,
  Settings,
  LogOut,
  Dumbbell,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/members", label: "Members", icon: Users },
  { href: "/check-in", label: "Check-in", icon: QrCode },
  { href: "/payments", label: "Payments", icon: Wallet },
  { href: "/classes", label: "Classes", icon: CalendarDays },
  { href: "/trainers", label: "Trainers", icon: UserCog },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Sidebar({
  staffName,
  role,
}: {
  staffName: string;
  role: string;
}) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <aside className="w-60 shrink-0 border-r border-border bg-surface flex flex-col h-screen sticky top-0">
      <div className="h-16 flex items-center gap-2.5 px-5 border-b border-border">
        <div className="w-7 h-7 rounded-md bg-accent flex items-center justify-center">
          <Dumbbell className="w-4 h-4 text-white" strokeWidth={2} />
        </div>
        <span className="font-medium text-text-primary text-[15px]">
          GymFlow
        </span>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-0.5">
        {NAV_ITEMS.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors ${
                isActive
                  ? "bg-accent-soft text-accent font-medium"
                  : "text-text-secondary hover:bg-background hover:text-text-primary"
              }`}
            >
              <Icon className="w-[18px] h-[18px]" strokeWidth={1.75} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-border">
        <div className="flex items-center gap-2.5 px-3 py-2">
          <div className="w-7 h-7 rounded-full bg-neutral-soft flex items-center justify-center text-xs font-medium text-text-primary">
            {staffName.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm text-text-primary truncate">{staffName}</p>
            <p className="text-xs text-text-muted capitalize">{role}</p>
          </div>
          <button
            onClick={handleSignOut}
            title="Sign out"
            className="text-text-muted hover:text-danger transition-colors p-1"
          >
            <LogOut className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </div>
      </div>
    </aside>
  );
}