<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know
 
This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->
 
---
 
# Rencana Pengembangan (Development Plan)
 
Kerjakan **berurutan per fase**. Selesaikan & verifikasi satu fase sebelum lanjut.
Sebelum menulis kode di setiap fase, **baca dokumentasi terkait di
`node_modules/next/dist/docs/`** (lihat aturan di atas). Detail domain & struktur
data ada di `CLAUDE.md`.
 
## Fase 0 — Inisialisasi & Fondasi
- [ ] Verifikasi konfigurasi proyek: App Router, TypeScript strict, ESLint, Tailwind, tanpa `src/`, tanpa React Compiler.
- [ ] Buat struktur folder dasar (`app/`, `lib/`, `data/`).
- [ ] Buat `layout.tsx` global + tema Tailwind dasar (warna, font, container).
- [ ] Siapkan `.env.example` (secret session, dll) dan `.gitignore` (abaikan `data/*.json` bila perlu).
## Fase 1 — Lapisan Data (JSON)
- [ ] Definisikan semua tipe TypeScript sesuai `CLAUDE.md` (`lib/types.ts`).
- [ ] Buat schema Zod di `lib/validation.ts`.
- [ ] Buat helper baca/tulis JSON yang aman (atomic write, handle file kosong).
- [ ] Implement repository `lib/db/*` (company, users, fields, prices, bookings) dengan CRUD dasar.
- [ ] Buat data seed contoh: 1 company, 1 admin (password ter-hash), beberapa lapangan + harga.
## Fase 2 — Sisi Customer (Publik)
- [ ] Landing page (`/`): info perusahaan + ringkasan lapangan.
- [ ] Daftar lapangan (`/lapangan`) dengan filter cabang olahraga.
- [ ] Detail lapangan (`/lapangan/[id]`): info, pilih tanggal, tampilkan slot kosong.
- [ ] Endpoint `GET /api/availability`: hitung slot kosong (cek booking `pending`/`approved` + `field.state`).
- [ ] Form booking + `POST /api/bookings`: buat booking `pending`, set `expiresAt` = +30 menit, generate `nomorBooking`.
- [ ] Generator QR (`lib/booking-code.ts`) berisi nomor booking.
- [ ] Halaman konfirmasi (`/booking/[nomorBooking]`): tampilkan QR + tombol WhatsApp (`wa.me`).
## Fase 3 — Autentikasi Admin
- [ ] Util auth: hash & verify password (bcrypt), buat/baca session cookie httpOnly.
- [ ] `POST /api/auth/login` & `/api/auth/logout`.
- [ ] Halaman `/admin/login`.
- [ ] `proxy.ts` (Next 16: pengganti `middleware.ts`): lindungi semua route `/admin/*` (redirect ke login bila belum auth).
## Fase 4 — Dashboard, Laporan & Manajemen Admin
- [ ] Dashboard `/admin`: statistik ringkas sesuai `CLAUDE.md` §7.
- [ ] `/admin/bookings`: cari berdasarkan nomor booking, approve / reject.
- [ ] `POST /api/bookings/[id]/approve`: status → `approved`, pembayaran → `lunas`, kunci slot, set `field.state` = `close`.
- [ ] `/admin/reports` + `GET /api/reports`: laporan **harian, bulanan, tahunan** (rekap akhir tahun + periode puncak), filter tanggal & per lapangan.
- [ ] Agregasi laporan di `lib/reports.ts`.
- [ ] `/admin/fields`: CRUD lapangan + ubah `state`.
- [ ] `/admin/prices`: CRUD harga per lapangan (atur manual, bisa banyak tarif).
- [ ] `/admin/company`: edit info perusahaan.
## Fase 5 — Penyempurnaan
- [ ] Validasi & error handling menyeluruh (form + API) dengan pesan jelas (Indonesia).
- [ ] Cegah double-booking (race condition) & jalankan auto-expire pending **30 menit**.
- [ ] Loading & empty states, notifikasi sukses/gagal.
- [ ] Responsif (mobile-first), aksesibilitas dasar.
- [ ] Rapikan ESLint/TypeScript (nol error), uji alur end-to-end.
## Fase 6 — Migrasi Database dengan Prisma (HANYA bila diperintahkan)
- [ ] Tunggu perintah eksplisit dari pemilik sebelum mulai.
- [ ] Setup **Prisma** + pilih provider DB; buat `schema.prisma` 1:1 dari tipe yang ada (pisahkan `booking_details` jadi tabel sendiri).
- [ ] Ganti implementasi `lib/db/*` ke Prisma Client; UI & route handler tidak perlu berubah.
- [ ] Buat skrip migrasi data dari JSON ke DB. Verifikasi integritas.
---
 
# Definition of Done (per fitur)
- Build & lint bersih (tanpa error TypeScript/ESLint).
- Input tervalidasi (Zod) di sisi server.
- Akses data hanya lewat `lib/db/*`.
- Route admin terlindungi.
- Alur diuji manual end-to-end dan berjalan sesuai `CLAUDE.md`.
# Pengingat Tetap
- **Baca `node_modules/next/dist/docs/` sebelum menulis kode Next.js.**
- **Data di JSON dulu**; migrasi ke DB pakai **Prisma**, dan hanya bila diperintah.
- Booking `pending` berlaku **30 menit**.
- **Tanyakan bila ambigu** — lihat daftar di `CLAUDE.md` §10.
