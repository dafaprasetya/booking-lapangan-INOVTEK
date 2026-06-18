"use client";

import { useState } from "react";

import type {
  DailyReport,
  MonthlyReport,
  Report,
  YearlyReport,
} from "@/lib/reports";
import { formatRupiah } from "@/lib/utils";

type ReportType = "daily" | "monthly" | "yearly";

function todayJakarta(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
  }).format(new Date());
}

const inputCls =
  "rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200";

export function ReportsView({
  fields,
}: {
  fields: Array<{ id: string; nama: string }>;
}) {
  const today = todayJakarta();
  const [type, setType] = useState<ReportType>("daily");
  const [date, setDate] = useState(today);
  const [month, setMonth] = useState(today.slice(0, 7));
  const [year, setYear] = useState(today.slice(0, 4));
  const [fieldId, setFieldId] = useState("");

  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadReport() {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ type });
      if (type === "daily") params.set("date", date);
      if (type === "monthly") params.set("month", month);
      if (type === "yearly") params.set("year", year);
      if (fieldId) params.set("fieldId", fieldId);

      const res = await fetch(`/api/reports?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Gagal memuat laporan");
      setReport(data as Report);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan");
      setReport(null);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-border bg-surface p-4">
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">Jenis</span>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as ReportType)}
            className={inputCls}
          >
            <option value="daily">Harian</option>
            <option value="monthly">Bulanan</option>
            <option value="yearly">Tahunan</option>
          </select>
        </label>

        {type === "daily" && (
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">Tanggal</span>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={inputCls}
            />
          </label>
        )}
        {type === "monthly" && (
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">Bulan</span>
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className={inputCls}
            />
          </label>
        )}
        {type === "yearly" && (
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">Tahun</span>
            <input
              type="number"
              value={year}
              min="2000"
              max="2100"
              onChange={(e) => setYear(e.target.value)}
              className={`${inputCls} w-28`}
            />
          </label>
        )}

        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">Lapangan</span>
          <select
            value={fieldId}
            onChange={(e) => setFieldId(e.target.value)}
            className={inputCls}
          >
            <option value="">Semua lapangan</option>
            {fields.map((f) => (
              <option key={f.id} value={f.id}>
                {f.nama}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          onClick={loadReport}
          disabled={loading}
          className="rounded-lg bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
        >
          {loading ? "Memuat…" : "Tampilkan"}
        </button>
      </div>

      {error && (
        <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {error}
        </p>
      )}

      {report && (
        <div className="mt-6">
          <Summary report={report} />
          {report.type === "daily" && <DailyTable report={report} />}
          {report.type === "monthly" && <MonthlyTable report={report} />}
          {report.type === "yearly" && <YearlyTable report={report} />}
        </div>
      )}

      {!report && !loading && !error && (
        <p className="mt-6 text-sm text-muted">
          Pilih filter lalu tekan <span className="font-medium">Tampilkan</span>.
        </p>
      )}
    </div>
  );
}

function Summary({ report }: { report: Report }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <Card label="Total booking" value={report.totalBooking} />
      <Card
        label="Pendapatan (lunas)"
        value={formatRupiah(report.totalPendapatan)}
      />
      <Card label="Disetujui" value={report.byStatus.approved} />
      <Card label="Pending" value={report.byStatus.pending} />
    </div>
  );
}

function Card({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-xl font-bold">{value}</p>
    </div>
  );
}

function TableShell({
  head,
  children,
}: {
  head: string[];
  children: React.ReactNode;
}) {
  return (
    <div className="mt-4 overflow-x-auto rounded-xl border border-border bg-surface">
      <table className="w-full text-sm">
        <thead className="border-b border-border text-left text-muted">
          <tr>
            {head.map((h) => (
              <th key={h} className="px-4 py-2 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

function DailyTable({ report }: { report: DailyReport }) {
  return (
    <TableShell head={["Nomor", "Lapangan", "Jam", "Status", "Total"]}>
      {report.bookings.map((b) => (
        <tr key={b.id} className="border-b border-border last:border-0">
          <td className="px-4 py-2 font-mono text-xs">{b.nomorBooking}</td>
          <td className="px-4 py-2">{b.detail.namaLapangan}</td>
          <td className="px-4 py-2">
            {b.detail.jamMulai}–{b.detail.jamSelesai}
          </td>
          <td className="px-4 py-2">{b.status}</td>
          <td className="px-4 py-2">{formatRupiah(b.detail.totalBayar)}</td>
        </tr>
      ))}
      {report.bookings.length === 0 && (
        <tr>
          <td colSpan={5} className="px-4 py-6 text-center text-muted">
            Tidak ada booking pada tanggal ini.
          </td>
        </tr>
      )}
    </TableShell>
  );
}

function MonthlyTable({ report }: { report: MonthlyReport }) {
  return (
    <>
      <TableShell head={["Tanggal", "Jumlah", "Pendapatan"]}>
        {report.perDay.map((r) => (
          <tr key={r.date} className="border-b border-border last:border-0">
            <td className="px-4 py-2">{r.date}</td>
            <td className="px-4 py-2">{r.count}</td>
            <td className="px-4 py-2">{formatRupiah(r.pendapatan)}</td>
          </tr>
        ))}
        {report.perDay.length === 0 && (
          <tr>
            <td colSpan={3} className="px-4 py-6 text-center text-muted">
              Tidak ada booking pada bulan ini.
            </td>
          </tr>
        )}
      </TableShell>
      <TopFields fields={report.topFields} />
    </>
  );
}

function YearlyTable({ report }: { report: YearlyReport }) {
  return (
    <>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-2">
        <Card
          label="Bulan tersibuk"
          value={
            report.peakMonth
              ? `${report.peakMonth.month} (${report.peakMonth.count})`
              : "—"
          }
        />
        <Card
          label="Hari tersibuk"
          value={
            report.peakDay
              ? `${report.peakDay.date} (${report.peakDay.count})`
              : "—"
          }
        />
      </div>
      <TableShell head={["Bulan", "Jumlah", "Pendapatan"]}>
        {report.perMonth.map((r) => (
          <tr key={r.month} className="border-b border-border last:border-0">
            <td className="px-4 py-2">{r.month}</td>
            <td className="px-4 py-2">{r.count}</td>
            <td className="px-4 py-2">{formatRupiah(r.pendapatan)}</td>
          </tr>
        ))}
        {report.perMonth.length === 0 && (
          <tr>
            <td colSpan={3} className="px-4 py-6 text-center text-muted">
              Tidak ada booking pada tahun ini.
            </td>
          </tr>
        )}
      </TableShell>
      <TopFields fields={report.topFields} />
    </>
  );
}

function TopFields({
  fields,
}: {
  fields: Array<{ fieldId: string; nama: string; count: number; revenue: number }>;
}) {
  if (fields.length === 0) return null;
  return (
    <div className="mt-4">
      <h3 className="text-sm font-semibold">Lapangan terlaris</h3>
      <ul className="mt-2 divide-y divide-border rounded-xl border border-border bg-surface">
        {fields.map((f) => (
          <li
            key={f.fieldId}
            className="flex items-center justify-between px-4 py-2 text-sm"
          >
            <span>{f.nama}</span>
            <span className="text-muted">
              {f.count} · {formatRupiah(f.revenue)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
