/**
 * PATCH  /api/prices/[id] — ganti definisi tarif (kirim ulang objek lengkap).
 * DELETE /api/prices/[id] — hapus tarif.
 */
import { requireAdmin } from "@/lib/api-auth";
import { deletePrice, updatePrice } from "@/lib/db/prices";
import { priceUpdateSchema } from "@/lib/validation";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdmin();
  if (auth instanceof Response) return auth;

  const { id } = await params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Body tidak valid" }, { status: 400 });
  }

  const parsed = priceUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Data tarif tidak valid", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const price = await updatePrice(id, parsed.data);
  if (!price) {
    return Response.json({ error: "Tarif tidak ditemukan" }, { status: 404 });
  }
  return Response.json({ price });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdmin();
  if (auth instanceof Response) return auth;

  const { id } = await params;
  const ok = await deletePrice(id);
  if (!ok) {
    return Response.json({ error: "Tarif tidak ditemukan" }, { status: 404 });
  }
  return Response.json({ ok: true });
}
