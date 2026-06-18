import type { Metadata } from "next";

import { LapanganFilter } from "@/components/lapangan-filter";
import { listFields } from "@/lib/db/fields";

export const metadata: Metadata = { title: "Daftar Lapangan" };

export default async function LapanganPage() {
  const fields = await listFields();

  return (
    <main className="container-page py-10">
      <h1 className="text-3xl font-bold tracking-tight">Daftar Lapangan</h1>
      <p className="mt-2 text-muted">
        Pilih lapangan, cek ketersediaan, lalu booking.
      </p>

      <div className="mt-6">
        {fields.length > 0 ? (
          <LapanganFilter fields={fields} />
        ) : (
          <p className="mt-8 rounded-xl border border-dashed border-border py-12 text-center text-muted">
            Belum ada lapangan terdaftar.
          </p>
        )}
      </div>
    </main>
  );
}
