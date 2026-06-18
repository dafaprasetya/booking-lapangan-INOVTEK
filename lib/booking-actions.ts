/**
 * Aksi admin atas booking (orkestrasi lintas-repo). Server-only.
 */
import {
  getBookingById,
  updateBooking,
} from "./db/bookings";
import { setFieldState } from "./db/fields";
import { nowJakartaTime, todayJakarta } from "./time";
import type { Booking } from "./types";
import { nowIso } from "./utils";

export type BookingActionResult =
  | { ok: true; booking: Booking }
  | { ok: false; status: number; error: string };

/** Apakah booking sedang berlangsung sekarang (WIB)? */
function isOngoingNow(booking: Booking): boolean {
  if (booking.detail.tanggal !== todayJakarta()) return false;
  const now = nowJakartaTime();
  return booking.detail.jamMulai <= now && now < booking.detail.jamSelesai;
}

/**
 * Approve booking: status -> approved, pembayaran -> lunas, slot terkunci.
 * Bila booking sedang berlangsung, `field.state` di-set `close`.
 */
export async function approveBooking(
  id: string,
  adminId: string,
): Promise<BookingActionResult> {
  const booking = await getBookingById(id);
  if (!booking) return { ok: false, status: 404, error: "Booking tidak ditemukan" };
  if (booking.status !== "pending") {
    return {
      ok: false,
      status: 409,
      error: "Hanya booking berstatus pending yang bisa di-approve",
    };
  }

  const updated = await updateBooking(id, {
    status: "approved",
    approvedBy: adminId,
    approvedAt: nowIso(),
    statusPembayaran: "lunas",
  });
  if (!updated) {
    return { ok: false, status: 404, error: "Booking tidak ditemukan" };
  }

  if (isOngoingNow(updated)) {
    await setFieldState(updated.fieldId, "close");
  }

  return { ok: true, booking: updated };
}

/** Reject booking: status -> rejected, pembayaran -> gagal, slot dilepas. */
export async function rejectBooking(id: string): Promise<BookingActionResult> {
  const booking = await getBookingById(id);
  if (!booking) return { ok: false, status: 404, error: "Booking tidak ditemukan" };
  if (booking.status !== "pending") {
    return {
      ok: false,
      status: 409,
      error: "Hanya booking berstatus pending yang bisa di-reject",
    };
  }

  const updated = await updateBooking(id, {
    status: "rejected",
    statusPembayaran: "gagal",
  });
  if (!updated) {
    return { ok: false, status: 404, error: "Booking tidak ditemukan" };
  }
  return { ok: true, booking: updated };
}
