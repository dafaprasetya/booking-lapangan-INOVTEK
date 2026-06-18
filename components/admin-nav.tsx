"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/admin", label: "Dashboard", exact: true },
  { href: "/admin/bookings", label: "Booking" },
  { href: "/admin/reports", label: "Laporan" },
  { href: "/admin/fields", label: "Lapangan" },
  { href: "/admin/prices", label: "Harga" },
  { href: "/admin/company", label: "Perusahaan" },
];

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto py-1 text-sm">
      {LINKS.map((l) => {
        const active = l.exact ? pathname === l.href : pathname.startsWith(l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            className={`whitespace-nowrap rounded-lg px-3 py-2 font-medium transition ${
              active
                ? "bg-brand-600 text-white"
                : "text-muted hover:bg-brand-50 hover:text-brand-700"
            }`}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
