/**
 * Perhitungan ketersediaan slot (murni). Slot berbasis jam: slot "08:00"
 * berarti rentang 08:00-09:00.
 *
 * Sebuah slot/rentang dianggap terisi bila tumpang tindih dengan booking yang
 * masih menahan slot (pending/approved). Lapangan `maintenance` tidak bisa
 * dibooking sama sekali (CLAUDE.md §4).
 */
import type { Booking, Field } from "./types";
import { hourLabel, hourOf, rangesOverlap } from "./time";

export interface DaySlot {
  /** Jam mulai slot, "HH:00". */
  jam: string;
  /** Jam selesai slot, "HH:00" (= jam + 1). */
  jamSelesai: string;
  available: boolean;
}

/** Hanya rentang jam (mulai-selesai) dari booking yang menahan slot. */
function holdingRanges(holding: Booking[]): Array<[string, string]> {
  return holding.map((b) => [b.detail.jamMulai, b.detail.jamSelesai]);
}

/**
 * Daftar slot per jam untuk satu lapangan pada satu tanggal.
 * `holding` = booking pending/approved lapangan tsb pada tanggal tsb.
 * Mengembalikan `[]` bila lapangan sedang maintenance.
 */
export function buildDaySlots(field: Field, holding: Booking[]): DaySlot[] {
  if (field.state === "maintenance") return [];
  const ranges = holdingRanges(holding);
  const open = hourOf(field.jamOperasional.buka);
  const close = hourOf(field.jamOperasional.tutup);
  const slots: DaySlot[] = [];
  for (let h = open; h + 1 <= close; h += 1) {
    const jam = hourLabel(h);
    const jamSelesai = hourLabel(h + 1);
    const taken = ranges.some(([s, e]) => rangesOverlap(jam, jamSelesai, s, e));
    slots.push({ jam, jamSelesai, available: !taken });
  }
  return slots;
}

/**
 * Apakah rentang [jamMulai, jamSelesai) sepenuhnya tersedia & valid
 * (dalam jam operasional, durasi positif, tidak bentrok, tidak maintenance)?
 */
export function isRangeAvailable(
  field: Field,
  holding: Booking[],
  jamMulai: string,
  jamSelesai: string,
): boolean {
  if (field.state === "maintenance") return false;
  if (jamMulai >= jamSelesai) return false;
  if (
    jamMulai < field.jamOperasional.buka ||
    jamSelesai > field.jamOperasional.tutup
  ) {
    return false;
  }
  return !holdingRanges(holding).some(([s, e]) =>
    rangesOverlap(jamMulai, jamSelesai, s, e),
  );
}
