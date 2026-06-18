"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import type { DaySlot } from "@/lib/availability";
import { getPriceOptions } from "@/lib/pricing";
import type { Field, Price } from "@/lib/types";
import { formatRupiah } from "@/lib/utils";

function todayWib(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
  }).format(new Date());
}

interface AvailabilityResponse {
  maintenance: boolean;
  slots: DaySlot[];
}

export function BookingWidget({
  field,
  prices,
}: {
  field: Field;
  prices: Price[];
}) {
  const router = useRouter();
  const minDate = useMemo(() => todayWib(), []);

  const [tanggal, setTanggal] = useState(minDate);
  const [slots, setSlots] = useState<DaySlot[] | null>(null);
  const [maintenance, setMaintenance] = useState(field.state === "maintenance");
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [jamMulai, setJamMulai] = useState("");
  const [jamSelesai, setJamSelesai] = useState("");
  const [priceId, setPriceId] = useState("");

  const [nama, setNama] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Muat slot setiap kali tanggal berubah. Semua setState berada di dalam
  // fungsi async (bukan badan efek langsung) agar tidak memicu cascading render.
  useEffect(() => {
    let cancelled = false;

    async function loadSlots() {
      setLoadingSlots(true);
      setLoadError(null);
      setSlots(null);
      setJamMulai("");
      setJamSelesai("");
      setPriceId("");
      try {
        const res = await fetch(
          `/api/availability?fieldId=${field.id}&tanggal=${tanggal}`,
        );
        if (!res.ok) throw new Error("Gagal memuat ketersediaan");
        const data = (await res.json()) as AvailabilityResponse;
        if (cancelled) return;
        setMaintenance(data.maintenance);
        setSlots(data.slots);
      } catch (err) {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : "Terjadi kesalahan");
        }
      } finally {
        if (!cancelled) setLoadingSlots(false);
      }
    }

    loadSlots();
    return () => {
      cancelled = true;
    };
  }, [field.id, tanggal]);

  const startOptions = useMemo(
    () => (slots ?? []).filter((s) => s.available).map((s) => s.jam),
    [slots],
  );

  // Jam selesai valid: rentang kontigu yang tersedia mulai dari jamMulai.
  const endOptions = useMemo(() => {
    if (!slots || !jamMulai) return [];
    const startIdx = slots.findIndex((s) => s.jam === jamMulai);
    if (startIdx === -1) return [];
    const ends: string[] = [];
    for (let i = startIdx; i < slots.length; i += 1) {
      if (!slots[i].available) break;
      ends.push(slots[i].jamSelesai);
    }
    return ends;
  }, [slots, jamMulai]);

  const priceOptions = useMemo(() => {
    if (!jamMulai || !jamSelesai) return [];
    return getPriceOptions(prices, tanggal, jamMulai, jamSelesai);
  }, [prices, tanggal, jamMulai, jamSelesai]);

  // Tarif efektif = pilihan eksplisit user bila masih valid, jika tidak ambil
  // yang termurah (opsi sudah diurut). Diturunkan, bukan disimpan via efek.
  const effectivePriceId =
    priceOptions.find((o) => o.priceId === priceId)?.priceId ??
    priceOptions[0]?.priceId ??
    "";
  const selectedOption = priceOptions.find(
    (o) => o.priceId === effectivePriceId,
  );
  const canSubmit =
    !maintenance &&
    jamMulai !== "" &&
    jamSelesai !== "" &&
    selectedOption !== undefined &&
    nama.trim() !== "" &&
    whatsapp.trim() !== "" &&
    !submitting;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fieldId: field.id,
          priceId: effectivePriceId,
          customerNama: nama.trim(),
          customerWhatsapp: whatsapp.trim(),
          tanggal,
          jamMulai,
          jamSelesai,
        }),
      });
      const data = (await res.json()) as { nomorBooking?: string; error?: string };
      if (!res.ok || !data.nomorBooking) {
        throw new Error(data.error ?? "Gagal membuat booking");
      }
      router.push(`/booking/${data.nomorBooking}`);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Terjadi kesalahan");
      setSubmitting(false);
    }
  }

  const inputCls =
    "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200";

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-border bg-surface p-5 shadow-sm"
    >
      <h2 className="text-lg font-semibold">Booking Lapangan</h2>

      {maintenance ? (
        <p className="mt-4 rounded-lg bg-zinc-100 px-3 py-3 text-sm text-zinc-600">
          Lapangan sedang dalam perawatan dan belum bisa dibooking.
        </p>
      ) : (
        <div className="mt-4 space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium">Tanggal</label>
            <input
              type="date"
              value={tanggal}
              min={minDate}
              onChange={(e) => setTanggal(e.target.value)}
              className={inputCls}
            />
          </div>

          {loadingSlots && (
            <p className="text-sm text-muted">Memuat ketersediaan…</p>
          )}
          {loadError && <p className="text-sm text-red-600">{loadError}</p>}

          {slots && !loadingSlots && (
            <>
              {startOptions.length === 0 ? (
                <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700">
                  Tidak ada slot tersedia pada tanggal ini.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-sm font-medium">
                      Jam mulai
                    </label>
                    <select
                      value={jamMulai}
                      onChange={(e) => {
                        setJamMulai(e.target.value);
                        setJamSelesai("");
                      }}
                      className={inputCls}
                    >
                      <option value="">Pilih…</option>
                      {startOptions.map((j) => (
                        <option key={j} value={j}>
                          {j}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium">
                      Jam selesai
                    </label>
                    <select
                      value={jamSelesai}
                      onChange={(e) => setJamSelesai(e.target.value)}
                      disabled={!jamMulai}
                      className={`${inputCls} disabled:opacity-50`}
                    >
                      <option value="">Pilih…</option>
                      {endOptions.map((j) => (
                        <option key={j} value={j}>
                          {j}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {jamMulai && jamSelesai && (
                <div>
                  <span className="mb-1 block text-sm font-medium">
                    Pilih tarif
                  </span>
                  {priceOptions.length === 0 ? (
                    <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700">
                      Belum ada tarif untuk durasi/jam ini. Hubungi admin.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {priceOptions.map((opt) => (
                        <label
                          key={opt.priceId}
                          className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg border px-3 py-2 text-sm ${
                            effectivePriceId === opt.priceId
                              ? "border-brand-500 bg-brand-50"
                              : "border-border"
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <input
                              type="radio"
                              name="priceId"
                              value={opt.priceId}
                              checked={effectivePriceId === opt.priceId}
                              onChange={() => setPriceId(opt.priceId)}
                            />
                            <span>
                              {opt.label}
                              <span className="ml-1 text-xs text-muted">
                                ({opt.type === "paket"
                                  ? `paket ${opt.durasiJam} jam`
                                  : "per jam"}
                                )
                              </span>
                            </span>
                          </span>
                          <span className="font-semibold">
                            {formatRupiah(opt.total)}
                          </span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Nama pemesan
                </label>
                <input
                  type="text"
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  placeholder="Nama lengkap"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">
                  Nomor WhatsApp
                </label>
                <input
                  type="tel"
                  inputMode="numeric"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="08xxxxxxxxxx"
                  className={inputCls}
                />
              </div>

              {selectedOption && (
                <div className="flex items-center justify-between border-t border-border pt-3 text-sm">
                  <span className="text-muted">Total</span>
                  <span className="text-lg font-bold text-brand-700">
                    {formatRupiah(selectedOption.total)}
                  </span>
                </div>
              )}

              {submitError && (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
                  {submitError}
                </p>
              )}

              <button
                type="submit"
                disabled={!canSubmit}
                className="w-full rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? "Memproses…" : "Booking & Lanjut ke WhatsApp"}
              </button>
              <p className="text-center text-xs text-muted">
                Slot ditahan 30 menit sampai pembayaran dikonfirmasi admin.
              </p>
            </>
          )}
        </div>
      )}
    </form>
  );
}
