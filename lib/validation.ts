/**
 * Schema validasi Zod (sumber kebenaran untuk semua input form & API).
 *
 * Konvensi:
 * - Literal union (state, status, dll) memakai array `as const` dari `lib/types.ts`.
 * - Skema "create"/"update" memvalidasi INPUT dari user; field turunan
 *   (id, timestamp, status server-side) diisi oleh repository, bukan oleh client.
 */
import * as z from "zod";
import {
  BOOKING_STATUSES,
  FIELD_STATES,
  PAYMENT_STATUSES,
} from "./types";

// ---------------------------------------------------------------------------
// Primitif yang dipakai ulang
// ---------------------------------------------------------------------------

/** Jam format "HH:MM" 24 jam. */
export const timeString = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Format jam harus HH:MM (24 jam)");

/** Tanggal kalender "YYYY-MM-DD". */
export const dateString = z.iso.date();

/** Nomor WhatsApp customer: boleh diawali "+" atau "0", 8-20 digit. */
export const customerWhatsapp = z
  .string()
  .trim()
  .regex(/^\+?[0-9]{8,20}$/, "Nomor WhatsApp tidak valid");

/** Nomor WhatsApp perusahaan: format internasional tanpa "+", mis. "628...". */
export const companyWhatsapp = z
  .string()
  .trim()
  .regex(/^[0-9]{8,20}$/, "Gunakan format internasional tanpa '+', mis. 628123456789");

// ---------------------------------------------------------------------------
// Company
// ---------------------------------------------------------------------------

export const companyUpdateSchema = z.object({
  name: z.string().trim().min(1, "Nama perusahaan wajib diisi"),
  noWhatsapp: companyWhatsapp,
  email: z.email("Email tidak valid"),
  content: z.string().trim().min(1, "Deskripsi wajib diisi"),
  alamat: z.string().trim().optional(),
  logo: z.string().trim().optional(),
});
export type CompanyUpdateInput = z.infer<typeof companyUpdateSchema>;

// ---------------------------------------------------------------------------
// User / Auth
// ---------------------------------------------------------------------------

export const loginSchema = z.object({
  email: z.email("Email tidak valid"),
  password: z.string().min(1, "Password wajib diisi"),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const userCreateSchema = z.object({
  email: z.email("Email tidak valid"),
  name: z.string().trim().min(1, "Nama wajib diisi"),
  /** Plaintext dari form; repository yang meng-hash. */
  password: z.string().min(8, "Password minimal 8 karakter"),
});
export type UserCreateInput = z.infer<typeof userCreateSchema>;

// ---------------------------------------------------------------------------
// Field / Lapangan
// ---------------------------------------------------------------------------

const jamOperasionalSchema = z
  .object({ buka: timeString, tutup: timeString })
  .refine((j) => j.buka < j.tutup, {
    message: "Jam buka harus lebih awal dari jam tutup",
    path: ["tutup"],
  });

export const fieldCreateSchema = z.object({
  nama: z.string().trim().min(1, "Nama lapangan wajib diisi"),
  cabangOlahraga: z
    .array(z.string().trim().min(1))
    .min(1, "Minimal satu cabang olahraga"),
  state: z.enum(FIELD_STATES).default("open"),
  deskripsi: z.string().trim().optional(),
  fasilitas: z.array(z.string().trim().min(1)).optional(),
  gambar: z.array(z.string().trim().min(1)).optional(),
  jamOperasional: jamOperasionalSchema,
});
export type FieldCreateInput = z.infer<typeof fieldCreateSchema>;

/** Semua field opsional untuk update parsial. */
export const fieldUpdateSchema = fieldCreateSchema.partial();
export type FieldUpdateInput = z.infer<typeof fieldUpdateSchema>;

/** Khusus ubah state lapangan (mis. set maintenance). */
export const fieldStateSchema = z.object({ state: z.enum(FIELD_STATES) });

// ---------------------------------------------------------------------------
// Price / Harga
// ---------------------------------------------------------------------------

/** Batas opsional rentang jam berlaku, dipakai kedua mode tarif. */
const hariBerlakuField = z.array(z.int().min(0).max(6)).optional();

/** jamMulai/jamSelesai harus berpasangan & berurutan. */
const windowPairValid = (p: { jamMulai?: string; jamSelesai?: string }) =>
  !p.jamMulai === !p.jamSelesai;
const windowOrderValid = (p: { jamMulai?: string; jamSelesai?: string }) =>
  !p.jamMulai || !p.jamSelesai || p.jamMulai < p.jamSelesai;
const PAIR_MSG = { message: "jamMulai dan jamSelesai harus diisi bersamaan", path: ["jamSelesai"] };
const ORDER_MSG = { message: "jamMulai harus lebih awal dari jamSelesai", path: ["jamSelesai"] };

const hourlyPriceSchema = z
  .object({
    type: z.literal("per_jam"),
    fieldId: z.uuid("fieldId tidak valid"),
    label: z.string().trim().optional(),
    hargaPerJam: z
      .int("Harga harus bilangan bulat")
      .positive("Harga per jam harus lebih dari 0"),
    hariBerlaku: hariBerlakuField,
    jamMulai: timeString.optional(),
    jamSelesai: timeString.optional(),
  })
  .refine(windowPairValid, PAIR_MSG)
  .refine(windowOrderValid, ORDER_MSG);

const packagePriceSchema = z
  .object({
    type: z.literal("paket"),
    fieldId: z.uuid("fieldId tidak valid"),
    label: z.string().trim().min(1, "Nama paket wajib diisi"),
    hargaPaket: z
      .int("Harga harus bilangan bulat")
      .positive("Harga paket harus lebih dari 0"),
    durasiJam: z.int().positive("Durasi paket minimal 1 jam"),
    hariBerlaku: hariBerlakuField,
    jamMulai: timeString.optional(),
    jamSelesai: timeString.optional(),
  })
  .refine(windowPairValid, PAIR_MSG)
  .refine(windowOrderValid, ORDER_MSG);

/** Membuat tarif: per_jam atau paket. */
export const priceCreateSchema = z.discriminatedUnion("type", [
  hourlyPriceSchema,
  packagePriceSchema,
]);
export type PriceCreateInput = z.infer<typeof priceCreateSchema>;

/**
 * Update tarif: kirim ulang objek tarif lengkap (boleh ganti `type`).
 * `id`/`fieldId`/timestamp tidak diubah dari body — `fieldId` lama dipertahankan
 * oleh repository.
 */
export const priceUpdateSchema = priceCreateSchema;
export type PriceUpdateInput = z.infer<typeof priceUpdateSchema>;

// ---------------------------------------------------------------------------
// Booking
// ---------------------------------------------------------------------------

/** Input customer saat membuat booking. */
export const bookingCreateSchema = z
  .object({
    fieldId: z.uuid("Lapangan tidak valid"),
    /** Tarif (per_jam / paket) yang dipilih customer; total dihitung ulang server. */
    priceId: z.uuid("Tarif tidak valid"),
    customerNama: z.string().trim().min(1, "Nama wajib diisi"),
    customerWhatsapp,
    tanggal: dateString,
    jamMulai: timeString,
    jamSelesai: timeString,
  })
  .refine((b) => b.jamMulai < b.jamSelesai, {
    message: "Jam mulai harus lebih awal dari jam selesai",
    path: ["jamSelesai"],
  });
export type BookingCreateInput = z.infer<typeof bookingCreateSchema>;

/** Query ketersediaan slot. */
export const availabilityQuerySchema = z.object({
  fieldId: z.uuid("Lapangan tidak valid"),
  tanggal: dateString,
});
export type AvailabilityQuery = z.infer<typeof availabilityQuerySchema>;

// ---------------------------------------------------------------------------
// Laporan
// ---------------------------------------------------------------------------

export const reportsQuerySchema = z.object({
  type: z.enum(["daily", "monthly", "yearly"]),
  /** Untuk harian, "YYYY-MM-DD". */
  date: dateString.optional(),
  /** Untuk bulanan, "YYYY-MM". */
  month: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Format bulan harus YYYY-MM")
    .optional(),
  /** Untuk tahunan, "YYYY". */
  year: z.string().regex(/^\d{4}$/, "Format tahun harus YYYY").optional(),
  fieldId: z.uuid().optional(),
});
export type ReportsQuery = z.infer<typeof reportsQuerySchema>;

// Re-export array status agar konsumen lain tidak perlu impor dari dua tempat.
export { BOOKING_STATUSES, PAYMENT_STATUSES };
