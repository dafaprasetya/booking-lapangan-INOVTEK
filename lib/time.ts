/**
 * Helper waktu kecil & murni (aman dipakai di server maupun client).
 * Jam selalu format "HH:MM" 24 jam pada batas jam (granularitas slot = 1 jam).
 */

/** Ambil komponen jam dari "HH:MM" -> number, mis. "08:00" -> 8. */
export function hourOf(time: string): number {
  return Number.parseInt(time.slice(0, 2), 10);
}

/** Format jam dua digit, mis. 8 -> "08:00". */
export function hourLabel(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00`;
}

/** Durasi (jam) antara dua waktu pada batas jam. */
export function durationHours(jamMulai: string, jamSelesai: string): number {
  return hourOf(jamSelesai) - hourOf(jamMulai);
}

/**
 * Hari dalam minggu (0=Minggu..6=Sabtu) untuk tanggal "YYYY-MM-DD".
 * Dihitung dari komponen kalender sehingga tidak bergantung timezone runtime.
 */
export function dayOfWeek(tanggal: string): number {
  const [y, m, d] = tanggal.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/** Dua rentang waktu (half-open) saling tumpang tindih? */
export function rangesOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string,
): boolean {
  return aStart < bEnd && bStart < aEnd;
}

/** Tanggal hari ini di zona WIB, "YYYY-MM-DD". */
export function todayJakarta(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(
    now,
  );
}

/** Jam saat ini di zona WIB, "HH:MM" (24 jam). */
export function nowJakartaTime(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(now);
}

/** Geser tanggal "YYYY-MM-DD" sebanyak `days` (boleh negatif). */
export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

/** Komponen bulan "YYYY-MM" dari tanggal "YYYY-MM-DD". */
export function monthOf(date: string): string {
  return date.slice(0, 7);
}

/** Komponen tahun "YYYY" dari tanggal "YYYY-MM-DD". */
export function yearOf(date: string): string {
  return date.slice(0, 4);
}

/**
 * Rentang minggu (Senin–Minggu) yang memuat `date`, sebagai [start, end]
 * inklusif dalam "YYYY-MM-DD".
 */
export function weekRange(date: string): [string, string] {
  // dayOfWeek: 0=Min..6=Sab. Mundur ke Senin.
  const dow = dayOfWeek(date);
  const offsetToMonday = dow === 0 ? 6 : dow - 1;
  const start = addDays(date, -offsetToMonday);
  return [start, addDays(start, 6)];
}
