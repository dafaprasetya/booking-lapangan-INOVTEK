/**
 * Util umum lintas-fitur. Tetap kecil & bebas dependensi.
 */

/** Generate ID baru (UUID v4). */
export function newId(): string {
  return crypto.randomUUID();
}

/** Timestamp ISO string saat ini (UTC). */
export function nowIso(): string {
  return new Date().toISOString();
}

/** ISO string `minutes` menit dari `from` (default: sekarang). */
export function addMinutesIso(minutes: number, from: Date = new Date()): string {
  return new Date(from.getTime() + minutes * 60_000).toISOString();
}

/** Format angka rupiah untuk tampilan, mis. 50000 -> "Rp 50.000". */
export function formatRupiah(value: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}
