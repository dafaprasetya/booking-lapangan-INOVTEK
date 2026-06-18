/**
 * Tipe domain aplikasi penyewaan lapangan.
 *
 * Dirancang agar 1:1 dengan model Prisma saat migrasi (lihat AGENTS.md Fase 6).
 * Konvensi:
 * - Semua uang = integer rupiah.
 * - Semua tanggal/waktu = ISO string (timezone acuan Asia/Jakarta / WIB).
 *
 * Literal union diekspor sebagai array `as const` agar bisa dipakai ulang
 * oleh schema Zod di `lib/validation.ts` (sumber kebenaran tunggal).
 */

// ---------------------------------------------------------------------------
// Enum-like literal unions
// ---------------------------------------------------------------------------

export const FIELD_STATES = ["open", "close", "maintenance"] as const;
export type FieldState = (typeof FIELD_STATES)[number];

export const BOOKING_STATUSES = [
  "pending",
  "approved",
  "rejected",
  "cancelled",
  "expired",
] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const PAYMENT_STATUSES = [
  "belum_bayar",
  "menunggu_konfirmasi",
  "lunas",
  "gagal",
] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const PRICE_TYPES = ["per_jam", "paket"] as const;
export type PriceType = (typeof PRICE_TYPES)[number];

export const USER_ROLES = ["admin"] as const;
export type UserRole = (typeof USER_ROLES)[number];

// ---------------------------------------------------------------------------
// Entitas
// ---------------------------------------------------------------------------

export interface Company {
  id: string;
  name: string;
  /** Format internasional tanpa "+", mis. "628123456789". */
  noWhatsapp: string;
  email: string;
  /** Deskripsi / "tentang kami". */
  content: string;
  alamat?: string;
  /** Path atau URL logo. */
  logo?: string;
  createdAt: string;
  updatedAt: string;
}

export interface User {
  id: string;
  email: string;
  name: string;
  /** SELALU di-hash (bcrypt). JANGAN simpan plaintext. */
  password: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

export interface Field {
  id: string;
  nama: string;
  /** mis. ["futsal","basket"] atau ["serbaguna"]. */
  cabangOlahraga: string[];
  state: FieldState;
  deskripsi?: string;
  fasilitas?: string[];
  gambar?: string[];
  /** Jam operasional, format "HH:MM". */
  jamOperasional: { buka: string; tutup: string };
  createdAt: string;
  updatedAt: string;
}

/**
 * Tarif lapangan, diatur manual oleh admin. Dua mode (discriminated by `type`):
 * - `per_jam`: dikenakan `hargaPerJam` × durasi sewa.
 * - `paket`:   harga tetap `hargaPaket` untuk durasi `durasiJam` (mis. "Paket 3
 *   Jam", "Paket Malam"). Boleh dibatasi rentang jam (`jamMulai`/`jamSelesai`).
 *
 * Disimpan flat (cocok 1:1 dengan satu tabel Prisma berkolom nullable + enum
 * `type`). Validasi kombinasi field dilakukan di `lib/validation.ts`.
 */
interface PriceBase {
  id: string;
  /** FK -> Field.id */
  fieldId: string;
  /** mis. "Weekday", "Weekend", "Paket Malam". */
  label?: string;
  /** 0-6 (Minggu..Sabtu); kosong/undefined = berlaku semua hari. */
  hariBerlaku?: number[];
  /** Opsional, batas rentang jam berlakunya tarif, format "HH:MM". */
  jamMulai?: string;
  jamSelesai?: string;
  createdAt: string;
  updatedAt: string;
}

export interface HourlyPrice extends PriceBase {
  type: "per_jam";
  /** Rupiah per jam. */
  hargaPerJam: number;
}

export interface PackagePrice extends PriceBase {
  type: "paket";
  /** Rupiah, harga tetap satu paket. */
  hargaPaket: number;
  /** Durasi paket dalam jam (mis. 3). */
  durasiJam: number;
}

export type Price = HourlyPrice | PackagePrice;

export interface BookingDetail {
  id: string;
  /** FK -> Booking.id */
  bookingId: string;
  /** Snapshot nama lapangan saat booking dibuat. */
  namaLapangan: string;
  /** "2026-06-20" */
  tanggal: string;
  /** "10:00" */
  jamMulai: string;
  /** "12:00" */
  jamSelesai: string;
  durasiJam: number;
  /** Rupiah. */
  totalBayar: number;
  statusPembayaran: PaymentStatus;
}

export interface Booking {
  id: string;
  /** Kode unik, mis. "BK-20260618-A1B2". */
  nomorBooking: string;
  /** FK -> Field.id */
  fieldId: string;
  customerNama: string;
  customerWhatsapp: string;
  status: BookingStatus;
  /** Fase JSON: di-embed. Fase Prisma: tabel terpisah. */
  detail: BookingDetail;
  /** User.id yang meng-approve. */
  approvedBy?: string;
  approvedAt?: string;
  /** createdAt + 30 menit (untuk auto-expire pending). */
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
}
