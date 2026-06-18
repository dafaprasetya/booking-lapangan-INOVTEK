"use client";

import { useMemo, useState } from "react";

import type { Field } from "@/lib/types";

import { FieldCard } from "./field-card";

function FilterButton({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full px-3.5 py-1.5 text-sm font-medium capitalize transition ${
        active
          ? "bg-brand-600 text-white"
          : "border border-border bg-surface hover:bg-brand-50 hover:text-brand-700"
      }`}
    >
      {label}
    </button>
  );
}

export function LapanganFilter({ fields }: { fields: Field[] }) {
  const cabangList = useMemo(() => {
    const set = new Set<string>();
    for (const f of fields) for (const c of f.cabangOlahraga) set.add(c);
    return Array.from(set).sort();
  }, [fields]);

  const [active, setActive] = useState<string | null>(null);
  const shown = active
    ? fields.filter((f) => f.cabangOlahraga.includes(active))
    : fields;

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <FilterButton
          label="Semua"
          active={active === null}
          onClick={() => setActive(null)}
        />
        {cabangList.map((c) => (
          <FilterButton
            key={c}
            label={c}
            active={active === c}
            onClick={() => setActive(c)}
          />
        ))}
      </div>

      {shown.length > 0 ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((f) => (
            <FieldCard key={f.id} field={f} />
          ))}
        </div>
      ) : (
        <p className="mt-10 text-center text-muted">
          Tidak ada lapangan untuk filter ini.
        </p>
      )}
    </div>
  );
}
