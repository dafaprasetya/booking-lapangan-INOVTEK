/**
 * PUT /api/company — simpan/perbarui info perusahaan (admin).
 */
import { requireAdmin } from "@/lib/api-auth";
import { saveCompany } from "@/lib/db/company";
import { companyUpdateSchema } from "@/lib/validation";

export async function PUT(request: Request) {
  const auth = await requireAdmin();
  if (auth instanceof Response) return auth;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Body tidak valid" }, { status: 400 });
  }

  const parsed = companyUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Data perusahaan tidak valid", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const company = await saveCompany(parsed.data);
  return Response.json({ company });
}
