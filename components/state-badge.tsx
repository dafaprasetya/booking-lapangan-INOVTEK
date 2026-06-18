import type { FieldState } from "@/lib/types";

const FIELD_STATE_LABEL: Record<FieldState, { label: string; cls: string }> = {
  open: { label: "Tersedia", cls: "bg-brand-100 text-brand-700" },
  close: { label: "Tersewa", cls: "bg-amber-100 text-amber-700" },
  maintenance: { label: "Perawatan", cls: "bg-zinc-200 text-zinc-600" },
};

export function FieldStateBadge({ state }: { state: FieldState }) {
  const { label, cls } = FIELD_STATE_LABEL[state];
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${cls}`}
    >
      {label}
    </span>
  );
}
