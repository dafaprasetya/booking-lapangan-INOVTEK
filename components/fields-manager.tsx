"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { FieldForm } from "@/components/field-form";
import { FieldStateBadge } from "@/components/state-badge";
import type { Field, FieldState } from "@/lib/types";

const STATES: FieldState[] = ["open", "close", "maintenance"];

export function FieldsManager({ fields }: { fields: Field[] }) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function refresh() {
    setCreating(false);
    setEditingId(null);
    router.refresh();
  }

  async function changeState(id: string, state: FieldState) {
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`/api/fields/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ state }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "Gagal");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setBusyId(null);
    }
  }

  async function remove(id: string, nama: string) {
    if (!window.confirm(`Hapus lapangan "${nama}" beserta tarifnya?`)) return;
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`/api/fields/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error((await res.json()).error ?? "Gagal menghapus");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted">{fields.length} lapangan</p>
        <button
          type="button"
          onClick={() => {
            setCreating((v) => !v);
            setEditingId(null);
          }}
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
        >
          {creating ? "Tutup" : "Tambah lapangan"}
        </button>
      </div>

      {error && (
        <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {error}
        </p>
      )}

      {creating && (
        <div className="mt-4">
          <FieldForm onSuccess={refresh} onCancel={() => setCreating(false)} />
        </div>
      )}

      <ul className="mt-4 space-y-3">
        {fields.map((f) => (
          <li
            key={f.id}
            className="rounded-xl border border-border bg-surface p-4"
          >
            {editingId === f.id ? (
              <FieldForm
                field={f}
                onSuccess={refresh}
                onCancel={() => setEditingId(null)}
              />
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{f.nama}</span>
                    <FieldStateBadge state={f.state} />
                  </div>
                  <p className="mt-1 text-sm text-muted">
                    {f.cabangOlahraga.join(", ")} · {f.jamOperasional.buka}–
                    {f.jamOperasional.tutup}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={f.state}
                    disabled={busyId === f.id}
                    onChange={(e) =>
                      changeState(f.id, e.target.value as FieldState)
                    }
                    className="rounded-lg border border-border bg-background px-2 py-1.5 text-sm"
                    aria-label="Ubah status"
                  >
                    {STATES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(f.id);
                      setCreating(false);
                    }}
                    className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium hover:bg-zinc-50"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(f.id, f.nama)}
                    disabled={busyId === f.id}
                    className="rounded-lg border border-red-300 px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
