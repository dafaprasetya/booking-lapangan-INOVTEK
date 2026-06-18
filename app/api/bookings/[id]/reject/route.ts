/**
 * POST /api/bookings/[id]/reject — admin menolak booking (slot dilepas).
 */
import { requireAdmin } from "@/lib/api-auth";
import { rejectBooking } from "@/lib/booking-actions";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdmin();
  if (auth instanceof Response) return auth;

  const { id } = await params;
  const result = await rejectBooking(id);
  if (!result.ok) {
    return Response.json({ error: result.error }, { status: result.status });
  }
  return Response.json({ ok: true, booking: result.booking });
}
