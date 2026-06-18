import type { Metadata } from "next";

import { PricesManager } from "@/components/prices-manager";
import { listFields } from "@/lib/db/fields";
import { listPrices } from "@/lib/db/prices";

export const metadata: Metadata = { title: "Harga" };
export const dynamic = "force-dynamic";

export default async function AdminPricesPage() {
  const [fields, prices] = await Promise.all([listFields(), listPrices()]);
  const sortedFields = [...fields].sort((a, b) => a.nama.localeCompare(b.nama));

  return (
    <div className="container-page py-8">
      <h1 className="text-2xl font-bold">Kelola Harga</h1>
      <p className="mt-1 text-muted">
        Atur tarif per jam atau paket untuk tiap lapangan.
      </p>
      <div className="mt-6">
        <PricesManager fields={sortedFields} prices={prices} />
      </div>
    </div>
  );
}
