/**
 * PATCH  /api/fields/[id] — update lapangan (termasuk ubah state).
 * DELETE /api/fields/[id] — hapus lapangan + tarifnya.
 */
import { requireAdmin } from "@/lib/api-auth";
import { deleteField, updateField } from "@/lib/db/fields";
import { deletePricesByField } from "@/lib/db/prices";
import { fieldUpdateSchema } from "@/lib/validation";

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

  const parsed = fieldUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Data lapangan tidak valid", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const field = await updateField(id, parsed.data);
  if (!field) {
    return Response.json({ error: "Lapangan tidak ditemukan" }, { status: 404 });
  }
  return Response.json({ field });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdmin();
  if (auth instanceof Response) return auth;

  const { id } = await params;
  const ok = await deleteField(id);
  if (!ok) {
    return Response.json({ error: "Lapangan tidak ditemukan" }, { status: 404 });
  }
  await deletePricesByField(id);
  return Response.json({ ok: true });
}
