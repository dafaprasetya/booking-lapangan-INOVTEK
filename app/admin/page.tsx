import { redirect } from "next/navigation";

import { BookingStatusBadge } from "@/components/booking-status-badge";
import { listBookings } from "@/lib/db/bookings";
import { listFields } from "@/lib/db/fields";
import { getDashboardStats } from "@/lib/reports";
import { getCurrentUser } from "@/lib/session";
import { formatRupiah } from "@/lib/utils";

export const dynamic = "force-dynamic";

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
    </div>
  );
}

export default async function AdminDashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");

  const [bookings, fields] = await Promise.all([listBookings(), listFields()]);
  const stats = getDashboardStats(bookings, fields);

  return (
    <div className="container-page py-8">
      <h1 className="text-2xl font-bold">Dashboard</h1>

      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Booking hari ini" value={stats.totalToday} />
        <StatCard label="Minggu ini" value={stats.totalThisWeek} />
        <StatCard label="Bulan ini" value={stats.totalThisMonth} />
        <StatCard
          label="Pendapatan (lunas)"
          value={formatRupiah(stats.revenueLunas)}
        />
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatCard label="Pending" value={stats.byStatus.pending} />
        <StatCard label="Disetujui" value={stats.byStatus.approved} />
        <StatCard label="Ditolak" value={stats.byStatus.rejected} />
        <StatCard label="Kedaluwarsa" value={stats.byStatus.expired} />
        <StatCard
          label="Lapangan (open/close/maint.)"
          value={`${stats.fieldsByState.open}/${stats.fieldsByState.close}/${stats.fieldsByState.maintenance}`}
        />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section>
          <h2 className="text-lg font-semibold">Lapangan Terlaris</h2>
          {stats.topFields.length > 0 ? (
            <ul className="mt-3 divide-y divide-border rounded-xl border border-border bg-surface">
              {stats.topFields.map((f) => (
                <li
                  key={f.fieldId}
                  className="flex items-center justify-between px-4 py-2.5 text-sm"
                >
                  <span>{f.nama}</span>
                  <span className="text-muted">
                    {f.count} booking · {formatRupiah(f.revenue)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-muted">Belum ada data.</p>
          )}
        </section>

        <section>
          <h2 className="text-lg font-semibold">Booking Terbaru</h2>
          {stats.recent.length > 0 ? (
            <div className="mt-3 overflow-x-auto rounded-xl border border-border bg-surface">
              <table className="w-full text-sm">
                <thead className="border-b border-border text-left text-muted">
                  <tr>
                    <th className="px-4 py-2 font-medium">Nomor</th>
                    <th className="px-4 py-2 font-medium">Lapangan</th>
                    <th className="px-4 py-2 font-medium">Tanggal</th>
                    <th className="px-4 py-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recent.map((b) => (
                    <tr key={b.id} className="border-b border-border last:border-0">
                      <td className="px-4 py-2 font-mono text-xs">
                        {b.nomorBooking}
                      </td>
                      <td className="px-4 py-2">{b.detail.namaLapangan}</td>
                      <td className="px-4 py-2">{b.detail.tanggal}</td>
                      <td className="px-4 py-2">
                        <BookingStatusBadge status={b.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="mt-3 text-sm text-muted">Belum ada booking.</p>
          )}
        </section>
      </div>
    </div>
  );
}
