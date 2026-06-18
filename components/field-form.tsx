"use client";

import { useState } from "react";

import type { Field, FieldState } from "@/lib/types";

const inputCls =
  "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200";

const STATES: FieldState[] = ["open", "close", "maintenance"];

function splitList(value: string): string[] {
  return value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function FieldForm({
  field,
  onSuccess,
  onCancel,
}: {
  field?: Field;
  onSuccess: () => void;
  onCancel?: () => void;
}) {
  const [form, setForm] = useState({
    nama: field?.nama ?? "",
    cabang: field?.cabangOlahraga.join(", ") ?? "",
    state: (field?.state ?? "open") as string,
    deskripsi: field?.deskripsi ?? "",
    fasilitas: field?.fasilitas?.join(", ") ?? "",
    buka: field?.jamOperasional.buka ?? "08:00",
    tutup: field?.jamOperasional.tutup ?? "23:00",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function set<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = {
        nama: form.nama.trim(),
        cabangOlahraga: splitList(form.cabang),
        state: form.state as FieldState,
        deskripsi: form.deskripsi.trim() || undefined,
        fasilitas: splitList(form.fasilitas),
        jamOperasional: { buka: form.buka, tutup: form.tutup },
      };
      const res = await fetch(
        field ? `/api/fields/${field.id}` : "/api/fields",
        {
          method: field ? "PATCH" : "POST",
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
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Nama</span>
          <input
            value={form.nama}
            onChange={(e) => set("nama", e.target.value)}
            required
            className={inputCls}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Status</span>
          <select
            value={form.state}
            onChange={(e) => set("state", e.target.value)}
            className={inputCls}
          >
            {STATES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="block">
        <span className="mb-1 block text-sm font-medium">
          Cabang olahraga (pisahkan dengan koma)
        </span>
        <input
          value={form.cabang}
          onChange={(e) => set("cabang", e.target.value)}
          placeholder="futsal, basket, voli"
          required
          className={inputCls}
        />
      </label>

      <label className="block">
        <span className="mb-1 block text-sm font-medium">Deskripsi</span>
        <textarea
          value={form.deskripsi}
          onChange={(e) => set("deskripsi", e.target.value)}
          rows={2}
          className={inputCls}
        />
      </label>

      <label className="block">
        <span className="mb-1 block text-sm font-medium">
          Fasilitas (pisahkan dengan koma)
        </span>
        <input
          value={form.fasilitas}
          onChange={(e) => set("fasilitas", e.target.value)}
          placeholder="Parkir, Toilet, Ruang ganti"
          className={inputCls}
        />
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Jam buka</span>
          <input
            type="time"
            value={form.buka}
            onChange={(e) => set("buka", e.target.value)}
            className={inputCls}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Jam tutup</span>
          <input
            type="time"
            value={form.tutup}
            onChange={(e) => set("tutup", e.target.value)}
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
          {saving ? "Menyimpan…" : field ? "Simpan perubahan" : "Tambah lapangan"}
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
