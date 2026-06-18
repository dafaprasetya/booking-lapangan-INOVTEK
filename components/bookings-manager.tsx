"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { BookingStatusBadge } from "@/components/booking-status-badge";
import type { Booking } from "@/lib/types";
import { formatRupiah } from "@/lib/utils";

export function BookingsManager({ bookings }: { bookings: Booking[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return bookings;
    return bookings.filter(
      (b) =>
        b.nomorBooking.toLowerCase().includes(q) ||
        b.customerNama.toLowerCase().includes(q),
    );
  }, [bookings, query]);

  async function act(id: string, kind: "approve" | "reject") {
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`/api/bookings/${id}/${kind}`, { method: "POST" });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) throw new Error(data.error ?? "Gagal memproses");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Cari nomor booking atau nama pemesan…"
        className="w-full max-w-md rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200"
      />

      {error && (
        <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {error}
        </p>
      )}

      <div className="mt-4 overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full text-sm">
          <thead className="border-b border-border text-left text-muted">
            <tr>
              <th className="px-4 py-2 font-medium">Nomor</th>
              <th className="px-4 py-2 font-medium">Lapangan</th>
              <th className="px-4 py-2 font-medium">Jadwal</th>
              <th className="px-4 py-2 font-medium">Pemesan</th>
              <th className="px-4 py-2 font-medium">Total</th>
              <th className="px-4 py-2 font-medium">Status</th>
              <th className="px-4 py-2 font-medium">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((b) => (
              <tr key={b.id} className="border-b border-border last:border-0">
                <td className="px-4 py-2 font-mono text-xs">{b.nomorBooking}</td>
                <td className="px-4 py-2">{b.detail.namaLapangan}</td>
                <td className="px-4 py-2 whitespace-nowrap">
                  {b.detail.tanggal}
                  <span className="text-muted">
                    {" "}
                    {b.detail.jamMulai}–{b.detail.jamSelesai}
                  </span>
                </td>
                <td className="px-4 py-2">
                  {b.customerNama}
                  <span className="block text-xs text-muted">
                    {b.customerWhatsapp}
                  </span>
                </td>
                <td className="px-4 py-2 whitespace-nowrap">
                  {formatRupiah(b.detail.totalBayar)}
                </td>
                <td className="px-4 py-2">
                  <BookingStatusBadge status={b.status} />
                </td>
                <td className="px-4 py-2">
                  {b.status === "pending" ? (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => act(b.id, "approve")}
                        disabled={busyId === b.id}
                        className="rounded-lg bg-brand-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-brand-700 disabled:opacity-50"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => act(b.id, "reject")}
                        disabled={busyId === b.id}
                        className="rounded-lg border border-red-300 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                      >
                        Reject
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs text-muted">—</span>
                  )}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-muted">
                  Tidak ada booking.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
