import type { Metadata } from "next";

import { ReportsView } from "@/components/reports-view";
import { listFields } from "@/lib/db/fields";

export const metadata: Metadata = { title: "Laporan" };
export const dynamic = "force-dynamic";

export default async function AdminReportsPage() {
  const fields = await listFields();

  return (
    <div className="container-page py-8">
      <h1 className="text-2xl font-bold">Laporan</h1>
      <p className="mt-1 text-muted">
        Rekap booking & pendapatan harian, bulanan, dan tahunan.
      </p>
      <div className="mt-6">
        <ReportsView fields={fields.map((f) => ({ id: f.id, nama: f.nama }))} />
      </div>
    </div>
  );
}
