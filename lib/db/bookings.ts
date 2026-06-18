/**
 * Repository booking (`data/bookings.json`).
 *
 * Fase JSON: `BookingDetail` di-embed di dalam `Booking.detail`.
 * Fase Prisma: detail dipisah jadi tabel sendiri (UI/route tidak berubah).
 */
import type {
  Booking,
  BookingDetail,
  BookingStatus,
  PaymentStatus,
} from "../types";
import { rangesOverlap } from "../time";
import { newId, nowIso } from "../utils";
import { readCollection, withFileLock, writeJson } from "./json-store";

const FILE = "bookings.json";

/** Status yang masih "menahan" slot (lihat CLAUDE.md §4). */
const SLOT_HOLDING: BookingStatus[] = ["pending", "approved"];

/** Dilempar `createBooking` bila slot keburu diambil booking lain (race). */
export class BookingConflictError extends Error {
  constructor(message = "Slot pada jam tersebut sudah dibooking") {
    super(message);
    this.name = "BookingConflictError";
  }
}

export function listBookings(): Promise<Booking[]> {
  return readCollection<Booking>(FILE);
}

export async function getBookingById(id: string): Promise<Booking | null> {
  const bookings = await listBookings();
  return bookings.find((b) => b.id === id) ?? null;
}

export async function getBookingByNomor(
  nomorBooking: string,
): Promise<Booking | null> {
  const bookings = await listBookings();
  return bookings.find((b) => b.nomorBooking === nomorBooking) ?? null;
}

export async function listBookingsByField(fieldId: string): Promise<Booking[]> {
  const bookings = await listBookings();
  return bookings.filter((b) => b.fieldId === fieldId);
}

/**
 * Booking yang masih menahan slot untuk satu lapangan pada satu tanggal.
 * Dipakai untuk cek ketersediaan & cegah double-booking (Fase 2/5).
 */
export async function listSlotHolding(
  fieldId: string,
  tanggal: string,
): Promise<Booking[]> {
  const bookings = await listBookings();
  return bookings.filter(
    (b) =>
      b.fieldId === fieldId &&
      b.detail.tanggal === tanggal &&
      SLOT_HOLDING.includes(b.status),
  );
}

export interface CreateBookingInput {
  nomorBooking: string;
  fieldId: string;
  customerNama: string;
  customerWhatsapp: string;
  /** createdAt + 30 menit. */
  expiresAt: string;
  /** Detail tanpa `id`/`bookingId` (diisi repository). */
  detail: Omit<BookingDetail, "id" | "bookingId">;
}

/** Buat booking baru berstatus `pending`. */
export function createBooking(input: CreateBookingInput): Promise<Booking> {
  return withFileLock(FILE, async () => {
    const bookings = await readCollection<Booking>(FILE);

    // Cek bentrok final di dalam lock (cegah double-booking saat race).
    const { tanggal, jamMulai, jamSelesai } = input.detail;
    const conflict = bookings.some(
      (b) =>
        b.fieldId === input.fieldId &&
        b.detail.tanggal === tanggal &&
        SLOT_HOLDING.includes(b.status) &&
        rangesOverlap(jamMulai, jamSelesai, b.detail.jamMulai, b.detail.jamSelesai),
    );
    if (conflict) throw new BookingConflictError();

    const now = nowIso();
    const id = newId();
    const booking: Booking = {
      id,
      nomorBooking: input.nomorBooking,
      fieldId: input.fieldId,
      customerNama: input.customerNama,
      customerWhatsapp: input.customerWhatsapp,
      status: "pending",
      detail: {
        id: newId(),
        bookingId: id,
        ...input.detail,
      },
      expiresAt: input.expiresAt,
      createdAt: now,
      updatedAt: now,
    };
    bookings.push(booking);
    await writeJson(FILE, bookings);
    return booking;
  });
}

export interface BookingPatch {
  status?: BookingStatus;
  approvedBy?: string;
  approvedAt?: string;
  expiresAt?: string;
  statusPembayaran?: PaymentStatus;
}

/** Update field mutable booking (status, approval, pembayaran). */
export function updateBooking(
  id: string,
  patch: BookingPatch,
): Promise<Booking | null> {
  return withFileLock(FILE, async () => {
    const bookings = await readCollection<Booking>(FILE);
    const idx = bookings.findIndex((b) => b.id === id);
    if (idx === -1) return null;
    const current = bookings[idx];
    const { statusPembayaran, ...rest } = patch;
    const updated: Booking = {
      ...current,
      ...rest,
      detail: statusPembayaran
        ? { ...current.detail, statusPembayaran }
        : current.detail,
      updatedAt: nowIso(),
    };
    bookings[idx] = updated;
    await writeJson(FILE, bookings);
    return updated;
  });
}

/**
 * Tandai semua booking `pending` yang sudah lewat `expiresAt` menjadi `expired`.
 * Mengembalikan jumlah yang diubah. (Dipakai auto-expire 30 menit — Fase 5.)
 */
export function expireOverduePending(now: string = nowIso()): Promise<number> {
  return withFileLock(FILE, async () => {
    const bookings = await readCollection<Booking>(FILE);
    let changed = 0;
    for (const b of bookings) {
      if (b.status === "pending" && b.expiresAt <= now) {
        b.status = "expired";
        b.detail.statusPembayaran = "gagal";
        b.updatedAt = now;
        changed += 1;
      }
    }
    if (changed > 0) await writeJson(FILE, bookings);
    return changed;
  });
}
