import { LucideIcon } from "lucide-react";

export function StatCard({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string | number;
  icon: LucideIcon;
}) {
  return (
    <div className="bg-surface border border-border rounded-xl p-5">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm text-text-secondary">{label}</span>
        <Icon className="w-4 h-4 text-text-muted" strokeWidth={1.75} />
      </div>
      <p className="text-2xl font-medium text-text-primary">{value}</p>
    </div>
  );
}