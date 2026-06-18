"use client";

import { useState } from "react";

import type { Field, Price } from "@/lib/types";

const inputCls =
  "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200";

const HARI = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

export function PriceForm({
  fields,
  price,
  defaultFieldId,
  onSuccess,
  onCancel,
}: {
  fields: Field[];
  price?: Price;
  defaultFieldId?: string;
  onSuccess: () => void;
  onCancel?: () => void;
}) {
  const [fieldId, setFieldId] = useState(
    price?.fieldId ?? defaultFieldId ?? fields[0]?.id ?? "",
  );
  const [type, setType] = useState<"per_jam" | "paket">(price?.type ?? "per_jam");
  const [label, setLabel] = useState(price?.label ?? "");
  const [harga, setHarga] = useState(
    price
      ? String(price.type === "paket" ? price.hargaPaket : price.hargaPerJam)
      : "",
  );
  const [durasi, setDurasi] = useState(
    price?.type === "paket" ? String(price.durasiJam) : "",
  );
  const [hari, setHari] = useState<number[]>(price?.hariBerlaku ?? []);
  const [jamMulai, setJamMulai] = useState(price?.jamMulai ?? "");
  const [jamSelesai, setJamSelesai] = useState(price?.jamSelesai ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggleHari(d: number) {
    setHari((cur) =>
      cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d].sort(),
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const base = {
        fieldId,
        label: label.trim() || undefined,
        hariBerlaku: hari.length > 0 ? hari : undefined,
        jamMulai: jamMulai || undefined,
        jamSelesai: jamSelesai || undefined,
      };
      const payload =
        type === "per_jam"
          ? { ...base, type: "per_jam", hargaPerJam: Number(harga) }
          : {
              ...base,
              type: "paket",
              hargaPaket: Number(harga),
              durasiJam: Number(durasi),
            };

      const res = await fetch(
        price ? `/api/prices/${price.id}` : "/api/prices",
        {
          method: price ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Gagal menyimpan");
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-3 rounded-xl border border-border bg-surface p-4"
    >
      {!price && (
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Lapangan</span>
          <select
            value={fieldId}
            onChange={(e) => setFieldId(e.target.value)}
            required
            className={inputCls}
          >
            {fields.map((f) => (
              <option key={f.id} value={f.id}>
                {f.nama}
              </option>
            ))}
          </select>
        </label>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Mode tarif</span>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as "per_jam" | "paket")}
            className={inputCls}
          >
            <option value="per_jam">Per jam</option>
            <option value="paket">Paket</option>
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium">
            Label {type === "paket" ? "(wajib)" : "(opsional)"}
          </span>
          <input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder={type === "paket" ? "Paket Malam" : "Weekday"}
            required={type === "paket"}
            className={inputCls}
          />
        </label>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-sm font-medium">
            {type === "paket" ? "Harga paket (Rp)" : "Harga per jam (Rp)"}
          </span>
          <input
            type="number"
            min="1"
            value={harga}
            onChange={(e) => setHarga(e.target.value)}
            required
            className={inputCls}
          />
        </label>
        {type === "paket" && (
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Durasi (jam)</span>
            <input
              type="number"
              min="1"
              value={durasi}
              onChange={(e) => setDurasi(e.target.value)}
              required
              className={inputCls}
            />
          </label>
        )}
      </div>

      <div>
        <span className="mb-1 block text-sm font-medium">
          Hari berlaku (kosong = semua hari)
        </span>
        <div className="flex flex-wrap gap-1.5">
          {HARI.map((h, idx) => (
            <button
              type="button"
              key={h}
              onClick={() => toggleHari(idx)}
              className={`rounded-lg px-2.5 py-1 text-sm ${
                hari.includes(idx)
                  ? "bg-brand-600 text-white"
                  : "border border-border hover:bg-brand-50"
              }`}
            >
              {h}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1 block text-sm font-medium">
            Jam mulai berlaku (opsional)
          </span>
          <input
            type="time"
            value={jamMulai}
            onChange={(e) => setJamMulai(e.target.value)}
            className={inputCls}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium">
            Jam selesai berlaku (opsional)
          </span>
          <input
            type="time"
            value={jamSelesai}
            onChange={(e) => setJamSelesai(e.target.value)}
            className={inputCls}
          />
        </label>
      </div>

      {error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {error}
        </p>
      )}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
        >
          {saving ? "Menyimpan…" : price ? "Simpan perubahan" : "Tambah tarif"}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-zinc-50"
          >
            Batal
          </button>
        )}
      </div>
    </form>
  );
}
