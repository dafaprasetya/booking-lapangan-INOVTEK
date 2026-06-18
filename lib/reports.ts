/**
 * Agregasi statistik & laporan (murni). Semua dihitung dari data booking.
 *
 * Konvensi:
 * - Booking dikelompokkan berdasarkan tanggal main (`detail.tanggal`).
 * - "Pendapatan" hanya dari booking yang pembayarannya `lunas`.
 */
import type {
  Booking,
  BookingStatus,
  Field,
  FieldState,
} from "./types";
import {
  BOOKING_STATUSES,
  FIELD_STATES,
} from "./types";
import { monthOf, todayJakarta, weekRange, yearOf } from "./time";

function emptyStatusCount(): Record<BookingStatus, number> {
  return Object.fromEntries(BOOKING_STATUSES.map((s) => [s, 0])) as Record<
    BookingStatus,
    number
  >;
}

function isLunas(b: Booking): boolean {
  return b.detail.statusPembayaran === "lunas";
}

function sumRevenue(bookings: Booking[]): number {
  return bookings.reduce(
    (acc, b) => acc + (isLunas(b) ? b.detail.totalBayar : 0),
    0,
  );
}

function countByStatus(bookings: Booking[]): Record<BookingStatus, number> {
  const acc = emptyStatusCount();
  for (const b of bookings) acc[b.status] += 1;
  return acc;
}

/** Lapangan terlaris (jumlah booking terbanyak), urut menurun. */
function topFields(
  bookings: Booking[],
  fields: Field[],
  limit = 5,
): Array<{ fieldId: string; nama: string; count: number; revenue: number }> {
  const nameOf = new Map(fields.map((f) => [f.id, f.nama]));
  const agg = new Map<string, { count: number; revenue: number }>();
  for (const b of bookings) {
    const cur = agg.get(b.fieldId) ?? { count: 0, revenue: 0 };
    cur.count += 1;
    if (isLunas(b)) cur.revenue += b.detail.totalBayar;
    agg.set(b.fieldId, cur);
  }
  return Array.from(agg.entries())
    .map(([fieldId, v]) => ({
      fieldId,
      nama: nameOf.get(fieldId) ?? "(lapangan dihapus)",
      count: v.count,
      revenue: v.revenue,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------

export interface DashboardStats {
  totalToday: number;
  totalThisWeek: number;
  totalThisMonth: number;
  byStatus: Record<BookingStatus, number>;
  revenueLunas: number;
  topFields: ReturnType<typeof topFields>;
  fieldsByState: Record<FieldState, number>;
  recent: Booking[];
}

export function getDashboardStats(
  bookings: Booking[],
  fields: Field[],
  today: string = todayJakarta(),
): DashboardStats {
  const [weekStart, weekEnd] = weekRange(today);
  const thisMonth = monthOf(today);

  const fieldsByState = Object.fromEntries(
    FIELD_STATES.map((s) => [s, 0]),
  ) as Record<FieldState, number>;
  for (const f of fields) fieldsByState[f.state] += 1;

  const recent = [...bookings]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 8);

  return {
    totalToday: bookings.filter((b) => b.detail.tanggal === today).length,
    totalThisWeek: bookings.filter(
      (b) => b.detail.tanggal >= weekStart && b.detail.tanggal <= weekEnd,
    ).length,
    totalThisMonth: bookings.filter((b) => monthOf(b.detail.tanggal) === thisMonth)
      .length,
    byStatus: countByStatus(bookings),
    revenueLunas: sumRevenue(bookings),
    topFields: topFields(bookings, fields),
    fieldsByState,
    recent,
  };
}

// ---------------------------------------------------------------------------
// Laporan periodik
// ---------------------------------------------------------------------------

export interface ReportSummary {
  totalBooking: number;
  totalPendapatan: number;
  byStatus: Record<BookingStatus, number>;
}

export interface DailyReport extends ReportSummary {
  type: "daily";
  date: string;
  bookings: Booking[];
}

export interface MonthlyBreakdownRow {
  date: string;
  count: number;
  pendapatan: number;
}

export interface MonthlyReport extends ReportSummary {
  type: "monthly";
  month: string; // YYYY-MM
  perDay: MonthlyBreakdownRow[];
  topFields: ReturnType<typeof topFields>;
}

export interface YearlyBreakdownRow {
  month: string; // YYYY-MM
  count: number;
  pendapatan: number;
}

export interface YearlyReport extends ReportSummary {
  type: "yearly";
  year: string;
  perMonth: YearlyBreakdownRow[];
  topFields: ReturnType<typeof topFields>;
  /** Periode puncak (bulan & hari tersibuk berdasarkan jumlah booking). */
  peakMonth: YearlyBreakdownRow | null;
  peakDay: { date: string; count: number } | null;
}

function applyFieldFilter(bookings: Booking[], fieldId?: string): Booking[] {
  return fieldId ? bookings.filter((b) => b.fieldId === fieldId) : bookings;
}

function summarize(bookings: Booking[]): ReportSummary {
  return {
    totalBooking: bookings.length,
    totalPendapatan: sumRevenue(bookings),
    byStatus: countByStatus(bookings),
  };
}

export function getDailyReport(
  allBookings: Booking[],
  date: string,
  fieldId?: string,
): DailyReport {
  const bookings = applyFieldFilter(allBookings, fieldId).filter(
    (b) => b.detail.tanggal === date,
  );
  return { type: "daily", date, bookings, ...summarize(bookings) };
}

export function getMonthlyReport(
  allBookings: Booking[],
  month: string,
  fields: Field[],
  fieldId?: string,
): MonthlyReport {
  const bookings = applyFieldFilter(allBookings, fieldId).filter(
    (b) => monthOf(b.detail.tanggal) === month,
  );

  const dayMap = new Map<string, MonthlyBreakdownRow>();
  for (const b of bookings) {
    const row = dayMap.get(b.detail.tanggal) ?? {
      date: b.detail.tanggal,
      count: 0,
      pendapatan: 0,
    };
    row.count += 1;
    if (isLunas(b)) row.pendapatan += b.detail.totalBayar;
    dayMap.set(b.detail.tanggal, row);
  }

  return {
    type: "monthly",
    month,
    perDay: Array.from(dayMap.values()).sort((a, b) =>
      a.date.localeCompare(b.date),
    ),
    topFields: topFields(bookings, fields),
    ...summarize(bookings),
  };
}

export function getYearlyReport(
  allBookings: Booking[],
  year: string,
  fields: Field[],
  fieldId?: string,
): YearlyReport {
  const bookings = applyFieldFilter(allBookings, fieldId).filter(
    (b) => yearOf(b.detail.tanggal) === year,
  );

  const monthMap = new Map<string, YearlyBreakdownRow>();
  const dayMap = new Map<string, number>();
  for (const b of bookings) {
    const m = monthOf(b.detail.tanggal);
    const row = monthMap.get(m) ?? { month: m, count: 0, pendapatan: 0 };
    row.count += 1;
    if (isLunas(b)) row.pendapatan += b.detail.totalBayar;
    monthMap.set(m, row);
    dayMap.set(b.detail.tanggal, (dayMap.get(b.detail.tanggal) ?? 0) + 1);
  }

  const perMonth = Array.from(monthMap.values()).sort((a, b) =>
    a.month.localeCompare(b.month),
  );
  const peakMonth =
    perMonth.length > 0
      ? perMonth.reduce((max, r) => (r.count > max.count ? r : max))
      : null;
  const peakDayEntry = Array.from(dayMap.entries()).sort(
    (a, b) => b[1] - a[1],
  )[0];

  return {
    type: "yearly",
    year,
    perMonth,
    topFields: topFields(bookings, fields),
    peakMonth,
    peakDay: peakDayEntry
      ? { date: peakDayEntry[0], count: peakDayEntry[1] }
      : null,
    ...summarize(bookings),
  };
}

export type Report = DailyReport | MonthlyReport | YearlyReport;
