import type { Metadata } from "next";

import { FieldsManager } from "@/components/fields-manager";
import { listFields } from "@/lib/db/fields";

export const metadata: Metadata = { title: "Lapangan" };
export const dynamic = "force-dynamic";

export default async function AdminFieldsPage() {
  const fields = (await listFields()).sort((a, b) =>
    a.nama.localeCompare(b.nama),
  );

  return (
    <div className="container-page py-8">
      <h1 className="text-2xl font-bold">Kelola Lapangan</h1>
      <p className="mt-1 text-muted">
        Tambah, ubah, hapus lapangan, dan atur status (termasuk maintenance).
      </p>
      <div className="mt-6">
        <FieldsManager fields={fields} />
      </div>
    </div>
  );
}
