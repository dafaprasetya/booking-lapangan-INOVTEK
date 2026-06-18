"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { PriceForm } from "@/components/price-form";
import type { Field, Price } from "@/lib/types";
import { formatRupiah } from "@/lib/utils";

const HARI = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

function amountLabel(p: Price): string {
  return p.type === "paket"
    ? `${formatRupiah(p.hargaPaket)} / ${p.durasiJam} jam`
    : `${formatRupiah(p.hargaPerJam)} / jam`;
}

function constraintLabel(p: Price): string | null {
  const parts: string[] = [];
  if (p.hariBerlaku && p.hariBerlaku.length > 0) {
    parts.push(p.hariBerlaku.map((d) => HARI[d]).join(", "));
  }
  if (p.jamMulai && p.jamSelesai) parts.push(`${p.jamMulai}–${p.jamSelesai}`);
  return parts.length > 0 ? parts.join(" · ") : null;
}

export function PricesManager({
  fields,
  prices,
}: {
  fields: Field[];
  prices: Price[];
}) {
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

  async function remove(id: string) {
    if (!window.confirm("Hapus tarif ini?")) return;
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`/api/prices/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error((await res.json()).error ?? "Gagal menghapus");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setBusyId(null);
    }
  }

  if (fields.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-border py-10 text-center text-muted">
        Tambah lapangan dulu sebelum mengatur tarif.
      </p>
    );
  }

  return (
    <div>
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => {
            setCreating((v) => !v);
            setEditingId(null);
          }}
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
        >
          {creating ? "Tutup" : "Tambah tarif"}
        </button>
      </div>

      {error && (
        <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {error}
        </p>
      )}

      {creating && (
        <div className="mt-4">
          <PriceForm
            fields={fields}
            onSuccess={refresh}
            onCancel={() => setCreating(false)}
          />
        </div>
      )}

      <div className="mt-4 space-y-6">
        {fields.map((field) => {
          const fieldPrices = prices.filter((p) => p.fieldId === field.id);
          return (
            <section key={field.id}>
              <h2 className="text-sm font-semibold">{field.nama}</h2>
              {fieldPrices.length === 0 ? (
                <p className="mt-2 text-sm text-muted">Belum ada tarif.</p>
              ) : (
                <ul className="mt-2 space-y-2">
                  {fieldPrices.map((p) => (
                    <li
                      key={p.id}
                      className="rounded-xl border border-border bg-surface p-3"
                    >
                      {editingId === p.id ? (
                        <PriceForm
                          fields={fields}
                          price={p}
                          onSuccess={refresh}
                          onCancel={() => setEditingId(null)}
                        />
                      ) : (
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <span className="font-medium">
                              {p.label ??
                                (p.type === "paket" ? "Paket" : "Per jam")}
                            </span>
                            <span className="ml-2 text-sm text-brand-700">
                              {amountLabel(p)}
                            </span>
                            {constraintLabel(p) && (
                              <span className="ml-2 text-xs text-muted">
                                {constraintLabel(p)}
                              </span>
                            )}
                          </div>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(p.id);
                                setCreating(false);
                              }}
                              className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium hover:bg-zinc-50"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => remove(p.id)}
                              disabled={busyId === p.id}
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
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
