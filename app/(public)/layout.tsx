import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getCompany } from "@/lib/db/company";

// Data perusahaan/lapangan/booking berubah saat runtime -> selalu render dinamis.
export const dynamic = "force-dynamic";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const company = await getCompany();
  return (
    <>
      <SiteHeader company={company} />
      <div className="flex-1">{children}</div>
      <SiteFooter company={company} />
    </>
  );
}
