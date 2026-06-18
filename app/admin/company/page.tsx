import type { Metadata } from "next";

import { CompanyForm } from "@/components/company-form";
import { getCompany } from "@/lib/db/company";

export const metadata: Metadata = { title: "Perusahaan" };
export const dynamic = "force-dynamic";

export default async function AdminCompanyPage() {
  const company = await getCompany();

  return (
    <div className="container-page py-8">
      <h1 className="text-2xl font-bold">Info Perusahaan</h1>
      <p className="mt-1 text-muted">
        Nomor WhatsApp di sini dipakai untuk tombol konfirmasi customer.
      </p>
      <div className="mt-6">
        <CompanyForm company={company} />
      </div>
    </div>
  );
}
