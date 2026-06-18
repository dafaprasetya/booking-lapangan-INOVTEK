/**
 * GET /api/availability?fieldId=<uuid>&tanggal=YYYY-MM-DD
 *
 * Mengembalikan slot per jam (tersedia/terisi), jam operasional, dan daftar
 * tarif lapangan. Pending kedaluwarsa dibersihkan dulu agar slot dilepas.
 */
import type { NextRequest } from "next/server";

import { buildDaySlots } from "@/lib/availability";
import {
  expireOverduePending,
  listSlotHolding,
} from "@/lib/db/bookings";
import { getFieldById } from "@/lib/db/fields";
import { listPricesByField } from "@/lib/db/prices";
import { availabilityQuerySchema } from "@/lib/validation";

export async function GET(request: NextRequest) {
  const parsed = availabilityQuerySchema.safeParse({
    fieldId: request.nextUrl.searchParams.get("fieldId"),
    tanggal: request.nextUrl.searchParams.get("tanggal"),
  });
  if (!parsed.success) {
    return Response.json(
      { error: "Parameter tidak valid", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const { fieldId, tanggal } = parsed.data;
  const field = await getFieldById(fieldId);
  if (!field) {
    return Response.json({ error: "Lapangan tidak ditemukan" }, { status: 404 });
  }

  await expireOverduePending();
  const holding = await listSlotHolding(fieldId, tanggal);

  return Response.json({
    maintenance: field.state === "maintenance",
    jamOperasional: field.jamOperasional,
    slots: buildDaySlots(field, holding),
    prices: await listPricesByField(fieldId),
  });
}
