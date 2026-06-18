import type { Company } from "@/lib/types";

export function SiteFooter({ company }: { company: Company | null }) {
  const year = new Date().getFullYear();
  return (
    <footer className="mt-16 border-t border-border bg-surface">
      <div className="container-page py-8 text-sm text-muted">
        <p className="font-medium text-foreground">
          {company?.name ?? "Sewa Lapangan"}
        </p>
        {company?.alamat && <p className="mt-1">{company.alamat}</p>}
        {company?.email && <p className="mt-1">Email: {company.email}</p>}
        {company?.noWhatsapp && (
          <p className="mt-1">WhatsApp: {company.noWhatsapp}</p>
        )}
        <p className="mt-4 text-xs">
          © {year} {company?.name ?? "Sewa Lapangan"}. Semua hak dilindungi.
        </p>
      </div>
    </footer>
  );
}
