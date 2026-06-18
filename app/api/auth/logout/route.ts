/**
 * POST /api/auth/logout — hapus cookie session admin.
 */
import { destroyUserSession } from "@/lib/session";

export async function POST() {
  await destroyUserSession();
  return Response.json({ ok: true });
}
