/**
 * POST /api/prices — buat tarif (per_jam / paket) untuk sebuah lapangan (admin).
 */
import { requireAdmin } from "@/lib/api-auth";
import { getFieldById } from "@/lib/db/fields";
import { createPrice } from "@/lib/db/prices";
import { priceCreateSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (auth instanceof Response) return auth;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Body tidak valid" }, { status: 400 });
  }

  const parsed = priceCreateSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Data tarif tidak valid", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const field = await getFieldById(parsed.data.fieldId);
  if (!field) {
    return Response.json({ error: "Lapangan tidak ditemukan" }, { status: 404 });
  }

  const price = await createPrice(parsed.data);
  return Response.json({ price }, { status: 201 });
}
