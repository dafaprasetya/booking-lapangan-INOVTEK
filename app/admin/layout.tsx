import Link from "next/link";

import { AdminNav } from "@/components/admin-nav";
import { LogoutButton } from "@/components/logout-button";
import { getCompany } from "@/lib/db/company";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  // Halaman login (user belum ada) dirender tanpa chrome admin. Proxy memastikan
  // hanya /admin/login yang bisa diakses tanpa session.
  if (!user) {
    return <div className="flex flex-1 flex-col">{children}</div>;
  }

  const company = await getCompany();

  return (
    <div className="flex min-h-full flex-col">
      <header className="border-b border-border bg-surface">
        <div className="container-page flex h-14 items-center justify-between">
          <Link href="/admin" className="font-semibold">
            Admin
            {company?.name ? (
              <span className="text-muted"> · {company.name}</span>
            ) : null}
          </Link>
          <div className="flex items-center gap-3 text-sm">
            <span className="hidden text-muted sm:inline">{user.name}</span>
            <LogoutButton />
          </div>
        </div>
        <div className="container-page">
          <AdminNav />
        </div>
      </header>
      <main className="flex-1">{children}</main>
    </div>
  );
}
