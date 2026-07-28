const STATUS_STYLES: Record<string, string> = {
  active: "bg-success-soft text-success",
  paid: "bg-success-soft text-success",
  attended: "bg-success-soft text-success",
  booked: "bg-success-soft text-success",
  expiring: "bg-warning-soft text-warning",
  pending: "bg-warning-soft text-warning",
  expired: "bg-danger-soft text-danger",
  cancelled: "bg-danger-soft text-danger",
  no_show: "bg-danger-soft text-danger",
  frozen: "bg-neutral-soft text-neutral",
  inactive: "bg-neutral-soft text-neutral",
};

export function Badge({ status }: { status: string }) {
  const style = STATUS_STYLES[status] ?? "bg-neutral-soft text-neutral";
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium capitalize ${style}`}
    >
      {status.replace("_", " ")}
    </span>
  );
}