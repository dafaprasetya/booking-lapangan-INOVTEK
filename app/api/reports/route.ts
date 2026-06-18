/**
 * GET /api/reports?type=daily|monthly|yearly[&date|&month|&year][&fieldId]
 * Hanya admin. Mengembalikan laporan teragregasi.
 */
import type { NextRequest } from "next/server";

import { requireAdmin } from "@/lib/api-auth";
import { listBookings } from "@/lib/db/bookings";
import { listFields } from "@/lib/db/fields";
import {
  getDailyReport,
  getMonthlyReport,
  getYearlyReport,
} from "@/lib/reports";
import { reportsQuerySchema } from "@/lib/validation";

export async function GET(request: NextRequest) {
  const auth = await requireAdmin();
  if (auth instanceof Response) return auth;

  const sp = request.nextUrl.searchParams;
  const parsed = reportsQuerySchema.safeParse({
    type: sp.get("type"),
    date: sp.get("date") ?? undefined,
    month: sp.get("month") ?? undefined,
    year: sp.get("year") ?? undefined,
    fieldId: sp.get("fieldId") ?? undefined,
  });
  if (!parsed.success) {
    return Response.json(
      { error: "Parameter laporan tidak valid", issues: parsed.error.issues },
      { status: 400 },
    );
  }
  const q = parsed.data;

  const [bookings, fields] = await Promise.all([listBookings(), listFields()]);

  switch (q.type) {
    case "daily":
      if (!q.date) {
        return Response.json({ error: "Parameter date wajib" }, { status: 400 });
      }
      return Response.json(getDailyReport(bookings, q.date, q.fieldId));
    case "monthly":
      if (!q.month) {
        return Response.json({ error: "Parameter month wajib" }, { status: 400 });
      }
      return Response.json(
        getMonthlyReport(bookings, q.month, fields, q.fieldId),
      );
    case "yearly":
      if (!q.year) {
        return Response.json({ error: "Parameter year wajib" }, { status: 400 });
      }
      return Response.json(getYearlyReport(bookings, q.year, fields, q.fieldId));
  }
}
