import Link from "next/link";

import type { Company } from "@/lib/types";

export function SiteHeader({ company }: { company: Company | null }) {
  return (
    <header className="sticky top-0 z-10 border-b border-border bg-surface/80 backdrop-blur">
      <div className="container-page flex h-16 items-center justify-between">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-base text-white">
            🏟️
          </span>
          <span className="truncate">{company?.name ?? "Sewa Lapangan"}</span>
        </Link>
        <nav className="flex items-center gap-1 text-sm">
          <Link
            href="/"
            className="rounded-lg px-3 py-2 hover:bg-brand-50 hover:text-brand-700"
          >
            Beranda
          </Link>
          <Link
            href="/lapangan"
            className="rounded-lg px-3 py-2 hover:bg-brand-50 hover:text-brand-700"
          >
            Lapangan
          </Link>
        </nav>
      </div>
    </header>
  );
}
