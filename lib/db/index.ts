/**
 * Titik impor tunggal untuk lapisan akses data.
 *
 * Semua akses data HARUS lewat modul ini (atau submodulnya) — jangan pernah
 * membaca/menulis file JSON langsung dari komponen atau route handler.
 * Saat migrasi ke Prisma, cukup ganti implementasi di balik modul-modul ini.
 */
export * as company from "./company";
export * as users from "./users";
export * as fields from "./fields";
export * as prices from "./prices";
export * as bookings from "./bookings";
