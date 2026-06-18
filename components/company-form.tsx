"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import type { Company } from "@/lib/types";

const inputCls =
  "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200";

export function CompanyForm({ company }: { company: Company | null }) {
  const router = useRouter();
  const [form, setForm] = useState({
    name: company?.name ?? "",
    noWhatsapp: company?.noWhatsapp ?? "",
    email: company?.email ?? "",
    content: company?.content ?? "",
    alamat: company?.alamat ?? "",
    logo: company?.logo ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  function set<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
    setSaved(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = {
        ...form,
        alamat: form.alamat.trim() || undefined,
        logo: form.logo.trim() || undefined,
      };
      const res = await fetch("/api/company", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Gagal menyimpan");
      setSaved(true);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="max-w-xl space-y-4 rounded-xl border border-border bg-surface p-5"
    >
      <Field label="Nama perusahaan">
        <input
          value={form.name}
          onChange={(e) => set("name", e.target.value)}
          required
          className={inputCls}
        />
      </Field>
      <Field label="Nomor WhatsApp (mis. 628123456789)">
        <input
          value={form.noWhatsapp}
          onChange={(e) => set("noWhatsapp", e.target.value)}
          required
          inputMode="numeric"
          className={inputCls}
        />
      </Field>
      <Field label="Email">
        <input
          type="email"
          value={form.email}
          onChange={(e) => set("email", e.target.value)}
          required
          className={inputCls}
        />
      </Field>
      <Field label="Deskripsi / Tentang kami">
        <textarea
          value={form.content}
          onChange={(e) => set("content", e.target.value)}
          required
          rows={4}
          className={inputCls}
        />
      </Field>
      <Field label="Alamat (opsional)">
        <input
          value={form.alamat}
          onChange={(e) => set("alamat", e.target.value)}
          className={inputCls}
        />
      </Field>
      <Field label="Logo URL/path (opsional)">
        <input
          value={form.logo}
          onChange={(e) => set("logo", e.target.value)}
          className={inputCls}
        />
      </Field>

      {error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {error}
        </p>
      )}
      {saved && (
        <p className="rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-700">
          Tersimpan.
        </p>
      )}

      <button
        type="submit"
        disabled={saving}
        className="rounded-lg bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
      >
        {saving ? "Menyimpan…" : "Simpan"}
      </button>
    </form>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium">{label}</span>
      {children}
    </label>
  );
}
