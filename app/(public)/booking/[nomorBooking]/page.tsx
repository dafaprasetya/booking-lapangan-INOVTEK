import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { bookingQrSvg } from "@/lib/booking-code";
import { getBookingByNomor } from "@/lib/db/bookings";
import { getCompany } from "@/lib/db/company";
import type { BookingStatus, PaymentStatus } from "@/lib/types";
import { formatRupiah } from "@/lib/utils";

export const metadata: Metadata = { title: "Konfirmasi Booking" };

const STATUS_LABEL: Record<BookingStatus, { label: string; cls: string }> = {
  pending: { label: "Menunggu konfirmasi", cls: "bg-amber-100 text-amber-700" },
  approved: { label: "Disetujui", cls: "bg-brand-100 text-brand-700" },
  rejected: { label: "Ditolak", cls: "bg-red-100 text-red-700" },
  cancelled: { label: "Dibatalkan", cls: "bg-zinc-200 text-zinc-600" },
  expired: { label: "Kedaluwarsa", cls: "bg-zinc-200 text-zinc-600" },
};

const PAYMENT_LABEL: Record<PaymentStatus, string> = {
  belum_bayar: "Belum bayar",
  menunggu_konfirmasi: "Menunggu konfirmasi",
  lunas: "Lunas",
  gagal: "Gagal",
};

export default async function BookingConfirmationPage({
  params,
}: {
  params: Promise<{ nomorBooking: string }>;
}) {
  const { nomorBooking } = await params;
  const booking = await getBookingByNomor(nomorBooking);
  if (!booking) notFound();

  const company = await getCompany();
  const qrSvg = await bookingQrSvg(booking.nomorBooking);
  const { detail } = booking;
  const status = STATUS_LABEL[booking.status];

  const waText = encodeURIComponent(
    `Halo${company?.name ? ` ${company.name}` : ""}, saya ingin konfirmasi pembayaran booking ${booking.nomorBooking} untuk ${detail.namaLapangan} pada ${detail.tanggal} jam ${detail.jamMulai}-${detail.jamSelesai}. Total ${formatRupiah(detail.totalBayar)}.`,
  );
  const waUrl = company?.noWhatsapp
    ? `https://wa.me/${company.noWhatsapp}?text=${waText}`
    : null;

  return (
    <main className="container-page max-w-2xl py-10">
      <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8">
        <div className="flex flex-col items-center text-center">
          <span
            className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-medium ${status.cls}`}
          >
            {status.label}
          </span>
          <h1 className="mt-3 text-2xl font-bold">Booking Diterima</h1>
          <p className="mt-1 text-muted">
            Tunjukkan QR & nomor booking ini saat konfirmasi pembayaran.
          </p>

          <div
            className="mt-6 h-48 w-48 rounded-xl border border-border bg-white p-2 [&_svg]:h-full [&_svg]:w-full"
            // QR berisi nomor booking (di-generate server-side).
            dangerouslySetInnerHTML={{ __html: qrSvg }}
          />
          <p className="mt-3 font-mono text-lg font-semibold tracking-wider">
            {booking.nomorBooking}
          </p>
        </div>

        <dl className="mt-8 divide-y divide-border rounded-xl border border-border text-sm">
          <Row label="Lapangan" value={detail.namaLapangan} />
          <Row label="Tanggal" value={detail.tanggal} />
          <Row
            label="Jam"
            value={`${detail.jamMulai} – ${detail.jamSelesai} (${detail.durasiJam} jam)`}
          />
          <Row label="Atas nama" value={booking.customerNama} />
          <Row label="WhatsApp" value={booking.customerWhatsapp} />
          <Row label="Pembayaran" value={PAYMENT_LABEL[detail.statusPembayaran]} />
          <Row
            label="Total"
            value={formatRupiah(detail.totalBayar)}
            emphasize
          />
        </dl>

        {booking.status === "pending" && (
          <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-center text-sm text-amber-700">
            Slot ditahan hingga 30 menit. Segera konfirmasi pembayaran via
            WhatsApp agar booking tidak kedaluwarsa.
          </p>
        )}

        {waUrl ? (
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-700"
          >
            Konfirmasi via WhatsApp
          </a>
        ) : (
          <p className="mt-6 text-center text-sm text-muted">
            Nomor WhatsApp perusahaan belum diatur.
          </p>
        )}
      </div>
    </main>
  );
}

function Row({
  label,
  value,
  emphasize,
}: {
  label: string;
  value: string;
  emphasize?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3">
      <dt className="text-muted">{label}</dt>
      <dd
        className={
          emphasize ? "text-base font-bold text-brand-700" : "font-medium"
        }
      >
        {value}
      </dd>
    </div>
  );
}
