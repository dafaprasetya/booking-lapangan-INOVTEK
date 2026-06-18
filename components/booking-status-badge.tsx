import type { BookingStatus } from "@/lib/types";

const STATUS: Record<BookingStatus, { label: string; cls: string }> = {
  pending: { label: "Pending", cls: "bg-amber-100 text-amber-700" },
  approved: { label: "Disetujui", cls: "bg-brand-100 text-brand-700" },
  rejected: { label: "Ditolak", cls: "bg-red-100 text-red-700" },
  cancelled: { label: "Dibatalkan", cls: "bg-zinc-200 text-zinc-600" },
  expired: { label: "Kedaluwarsa", cls: "bg-zinc-200 text-zinc-600" },
};

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  const { label, cls } = STATUS[status];
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${cls}`}
    >
      {label}
    </span>
  );
}
