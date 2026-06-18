/**
 * POST /api/fields — buat lapangan (admin).
 */
import { requireAdmin } from "@/lib/api-auth";
import { createField } from "@/lib/db/fields";
import { fieldCreateSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (auth instanceof Response) return auth;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Body tidak valid" }, { status: 400 });
  }

  const parsed = fieldCreateSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Data lapangan tidak valid", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const field = await createField(parsed.data);
  return Response.json({ field }, { status: 201 });
}
