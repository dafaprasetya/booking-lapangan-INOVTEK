/**
 * POST /api/bookings — buat booking baru (status `pending`, tahan slot 30 menit).
 *
 * Server adalah otoritas: ketersediaan dicek ulang dan `totalBayar` dihitung
 * ulang dari tarif yang dipilih (anti-tamper). Bentrok slot saat race dicegah
 * secara atomik di dalam `createBooking`.
 */
import type { NextRequest } from "next/server";

import { isRangeAvailable } from "@/lib/availability";
import { generateBookingCode } from "@/lib/booking-code";
import {
  BookingConflictError,
  createBooking,
  expireOverduePending,
  getBookingByNomor,
  listSlotHolding,
} from "@/lib/db/bookings";
import { getFieldById } from "@/lib/db/fields";
import { getPriceById } from "@/lib/db/prices";
import { computeTotal } from "@/lib/pricing";
import { durationHours } from "@/lib/time";
import { addMinutesIso } from "@/lib/utils";
import { bookingCreateSchema } from "@/lib/validation";

const PENDING_MINUTES = 30;

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Body bukan JSON yang valid" }, { status: 400 });
  }

  const parsed = bookingCreateSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Data booking tidak valid", issues: parsed.error.issues },
      { status: 400 },
    );
  }
  const {
    fieldId,
    priceId,
    customerNama,
    customerWhatsapp,
    tanggal,
    jamMulai,
    jamSelesai,
  } = parsed.data;

  const field = await getFieldById(fieldId);
  if (!field) {
    return Response.json({ error: "Lapangan tidak ditemukan" }, { status: 404 });
  }
  if (field.state === "maintenance") {
    return Response.json(
      { error: "Lapangan sedang dalam perawatan dan tidak bisa dibooking" },
      { status: 409 },
    );
  }

  await expireOverduePending();
  const holding = await listSlotHolding(fieldId, tanggal);
  if (!isRangeAvailable(field, holding, jamMulai, jamSelesai)) {
    return Response.json(
      { error: "Slot pada jam tersebut tidak tersedia" },
      { status: 409 },
    );
  }

  const price = await getPriceById(priceId);
  if (!price || price.fieldId !== fieldId) {
    return Response.json({ error: "Tarif tidak ditemukan" }, { status: 400 });
  }
  const totalBayar = computeTotal(price, tanggal, jamMulai, jamSelesai);
  if (totalBayar === null) {
    return Response.json(
      { error: "Tarif yang dipilih tidak berlaku untuk jam tersebut" },
      { status: 400 },
    );
  }

  // Nomor booking unik (collision sangat jarang; coba beberapa kali).
  let nomorBooking = generateBookingCode();
  for (let i = 0; i < 5 && (await getBookingByNomor(nomorBooking)); i += 1) {
    nomorBooking = generateBookingCode();
  }

  try {
    const booking = await createBooking({
      nomorBooking,
      fieldId,
      customerNama,
      customerWhatsapp,
      expiresAt: addMinutesIso(PENDING_MINUTES),
      detail: {
        namaLapangan: field.nama,
        tanggal,
        jamMulai,
        jamSelesai,
        durasiJam: durationHours(jamMulai, jamSelesai),
        totalBayar,
        statusPembayaran: "menunggu_konfirmasi",
      },
    });
    return Response.json(
      { nomorBooking: booking.nomorBooking },
      { status: 201 },
    );
  } catch (err) {
    if (err instanceof BookingConflictError) {
      return Response.json({ error: err.message }, { status: 409 });
    }
    throw err;
  }
}
