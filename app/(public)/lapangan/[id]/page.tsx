import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { BookingWidget } from "@/components/booking-widget";
import { FieldStateBadge } from "@/components/state-badge";
import { getFieldById } from "@/lib/db/fields";
import { listPricesByField } from "@/lib/db/prices";
import type { Price } from "@/lib/types";
import { formatRupiah } from "@/lib/utils";

const HARI = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const field = await getFieldById(id);
  return { title: field?.nama ?? "Lapangan" };
}

function priceAmount(price: Price): string {
  return price.type === "paket"
    ? `${formatRupiah(price.hargaPaket)} / ${price.durasiJam} jam`
    : `${formatRupiah(price.hargaPerJam)} / jam`;
}

function priceConstraint(price: Price): string | null {
  const parts: string[] = [];
  if (price.hariBerlaku && price.hariBerlaku.length > 0) {
    parts.push(price.hariBerlaku.map((d) => HARI[d]).join(", "));
  }
  if (price.jamMulai && price.jamSelesai) {
    parts.push(`${price.jamMulai}–${price.jamSelesai}`);
  }
  return parts.length > 0 ? parts.join(" · ") : null;
}

export default async function DetailLapanganPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const field = await getFieldById(id);
  if (!field) notFound();
  const prices = await listPricesByField(id);

  return (
    <main className="container-page py-10">
      <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
        {/* Info lapangan */}
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-bold tracking-tight">{field.nama}</h1>
            <FieldStateBadge state={field.state} />
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {field.cabangOlahraga.map((c) => (
              <span
                key={c}
                className="rounded-full bg-brand-50 px-2.5 py-0.5 text-sm capitalize text-brand-700"
              >
                {c}
              </span>
            ))}
          </div>

          {field.deskripsi && (
            <p className="mt-5 text-muted">{field.deskripsi}</p>
          )}

          <dl className="mt-6 grid grid-cols-2 gap-4 text-sm sm:max-w-md">
            <div>
              <dt className="text-muted">Jam operasional</dt>
              <dd className="font-medium">
                {field.jamOperasional.buka} – {field.jamOperasional.tutup}
              </dd>
            </div>
          </dl>

          {field.fasilitas && field.fasilitas.length > 0 && (
            <div className="mt-6">
              <h2 className="text-sm font-semibold">Fasilitas</h2>
              <ul className="mt-2 flex flex-wrap gap-2">
                {field.fasilitas.map((f) => (
                  <li
                    key={f}
                    className="rounded-lg border border-border bg-surface px-2.5 py-1 text-sm text-muted"
                  >
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-8">
            <h2 className="text-sm font-semibold">Daftar Tarif</h2>
            {prices.length > 0 ? (
              <ul className="mt-2 divide-y divide-border rounded-xl border border-border bg-surface">
                {prices.map((p) => {
                  const constraint = priceConstraint(p);
                  return (
                    <li
                      key={p.id}
                      className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
                    >
                      <span>
                        <span className="font-medium">
                          {p.label ??
                            (p.type === "paket" ? "Paket" : "Tarif per jam")}
                        </span>
                        {constraint && (
                          <span className="ml-2 text-xs text-muted">
                            {constraint}
                          </span>
                        )}
                      </span>
                      <span className="font-semibold text-brand-700">
                        {priceAmount(p)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-muted">
                Belum ada tarif. Hubungi admin.
              </p>
            )}
          </div>
        </div>

        {/* Booking */}
        <div className="lg:sticky lg:top-20 lg:self-start">
          <BookingWidget field={field} prices={prices} />
        </div>
      </div>
    </main>
  );
}
