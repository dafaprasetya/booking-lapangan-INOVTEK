import Link from "next/link";

import { FieldCard } from "@/components/field-card";
import { getCompany } from "@/lib/db/company";
import { listFields } from "@/lib/db/fields";

export default async function HomePage() {
  const [company, fields] = await Promise.all([getCompany(), listFields()]);
  const featured = fields.slice(0, 3);

  return (
    <main>
      <section className="container-page py-16 sm:py-24">
        <div className="max-w-2xl">
          <span className="inline-flex items-center rounded-full bg-brand-100 px-3 py-1 text-sm font-medium text-brand-700">
            Booking online · konfirmasi via WhatsApp
          </span>
          <h1 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">
            {company?.name ?? "Sewa Lapangan Serbaguna"}
          </h1>
          <p className="mt-4 text-lg text-muted">
            {company?.content ??
              "Sewa lapangan untuk futsal, basket, voli, dan acara lainnya. Cek ketersediaan dan booking dalam hitungan menit."}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/lapangan"
              className="inline-flex items-center justify-center rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700"
            >
              Lihat Lapangan
            </Link>
            {company?.noWhatsapp && (
              <a
                href={`https://wa.me/${company.noWhatsapp}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center rounded-lg border border-border px-5 py-2.5 text-sm font-semibold transition hover:bg-brand-50 hover:text-brand-700"
              >
                Hubungi via WhatsApp
              </a>
            )}
          </div>
        </div>
      </section>

      <section className="container-page pb-8">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">Lapangan Tersedia</h2>
          <Link
            href="/lapangan"
            className="text-sm font-medium text-brand-700 hover:underline"
          >
            Lihat semua →
          </Link>
        </div>

        {featured.length > 0 ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((f) => (
              <FieldCard key={f.id} field={f} />
            ))}
          </div>
        ) : (
          <p className="mt-8 rounded-xl border border-dashed border-border py-12 text-center text-muted">
            Belum ada lapangan. Tambahkan lewat dashboard admin.
          </p>
        )}
      </section>
    </main>
  );
}
