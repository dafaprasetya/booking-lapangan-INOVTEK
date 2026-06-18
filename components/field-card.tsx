import Link from "next/link";

import type { Field } from "@/lib/types";

import { FieldStateBadge } from "./state-badge";

export function FieldCard({ field }: { field: Field }) {
  return (
    <Link
      href={`/lapangan/${field.id}`}
      className="group block rounded-xl border border-border bg-surface p-5 transition hover:border-brand-300 hover:shadow-md"
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-lg font-semibold group-hover:text-brand-700">
          {field.nama}
        </h3>
        <FieldStateBadge state={field.state} />
      </div>

      <div className="mt-2 flex flex-wrap gap-1.5">
        {field.cabangOlahraga.map((c) => (
          <span
            key={c}
            className="rounded-full bg-brand-50 px-2 py-0.5 text-xs capitalize text-brand-700"
          >
            {c}
          </span>
        ))}
      </div>

      {field.deskripsi && (
        <p className="mt-3 line-clamp-2 text-sm text-muted">{field.deskripsi}</p>
      )}

      <p className="mt-3 text-xs text-muted">
        Jam operasional {field.jamOperasional.buka}–{field.jamOperasional.tutup}
      </p>
    </Link>
  );
}
