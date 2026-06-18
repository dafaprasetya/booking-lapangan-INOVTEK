@AGENTS.md

# CLAUDE.md

> Panduan utama untuk AI agent (Claude) saat mengerjakan proyek ini.
> Baca file ini lebih dulu di setiap sesi. Aturan teknis Next.js ada di `AGENTS.md`.

---

## 1. Ringkasan Proyek

Aplikasi web **penyewaan lapangan serbaguna**. Satu lapangan bisa dipakai untuk
berbagai cabang olahraga (futsal, sepak bola, basket, voli, pencak silat, seni
pertunjukan, dll). Aplikasi punya dua sisi:

- **Sisi customer (publik):** lihat lapangan, cek ketersediaan, booking, lalu
  diarahkan ke WhatsApp untuk konfirmasi pembayaran (membawa QR berisi nomor booking).
- **Sisi admin (pemilik):** login, dashboard statistik, laporan periodik, cari &
  approve booking, kelola lapangan, kelola harga, kelola info perusahaan.

Pembayaran **tidak** memakai payment gateway. Konfirmasi dilakukan manual oleh
admin via WhatsApp.

---

## 2. Tech Stack

- **Next.js** (App Router) + **TypeScript** (strict)
- **Tailwind CSS**
- **ESLint** aktif
- **Tanpa** React Compiler
- **Tanpa** direktori `src/` (kode langsung di root: `app/`, `lib/`, dst.)
- Validasi schema: **Zod**
- Hash password: **bcrypt** (atau argon2)
- Penyimpanan data fase awal: **file JSON**
- ORM saat migrasi database: **Prisma** (lihat Aturan §11)

> ⚠️ Versi Next.js di proyek ini sudah dimodifikasi. **Selalu baca**
> `node_modules/next/dist/docs/` sebelum menulis kode (lihat `AGENTS.md`).

---

## 3. Struktur Folder (target)

```
app/
  layout.tsx
  page.tsx                       # landing (publik)
  lapangan/
    page.tsx                     # daftar lapangan
    [id]/page.tsx                # detail + cek ketersediaan + form booking
  booking/
    [nomorBooking]/page.tsx      # halaman konfirmasi + QR + tombol WhatsApp
  admin/
    login/page.tsx
    page.tsx                     # dashboard statistik
    bookings/page.tsx            # cari & approve booking
    reports/page.tsx             # laporan harian / bulanan / tahunan
    fields/page.tsx              # CRUD lapangan
    prices/page.tsx              # CRUD harga (atur manual)
    company/page.tsx             # edit info perusahaan
  api/
    auth/login/route.ts
    auth/logout/route.ts
    fields/route.ts
    fields/[id]/route.ts
    availability/route.ts        # cek slot kosong
    prices/route.ts
    bookings/route.ts            # POST: buat booking
    bookings/[id]/approve/route.ts
    reports/route.ts             # data laporan harian/bulanan/tahunan
data/                            # sumber data JSON (fase awal)
  company.json
  users.json
  fields.json
  prices.json
  bookings.json
lib/
  db/                            # lapisan akses data (repository) -> mudah migrasi
    company.ts
    users.ts
    fields.ts
    prices.ts
    bookings.ts
  auth.ts                        # session, hash, guard
  validation.ts                  # schema Zod
  booking-code.ts                # generator nomor booking + QR
  reports.ts                     # agregasi laporan
  utils.ts
proxy.ts                         # proteksi route /admin (Next 16: pengganti middleware.ts)
```

> **Penting:** Semua akses data lewat `lib/db/*`. Jangan baca/tulis file JSON
> langsung dari komponen atau route handler. Saat migrasi ke Prisma nanti, cukup
> ganti isi `lib/db/*` tanpa menyentuh UI.

---

## 4. Struktur Data

Disimpan sebagai JSON di fase awal, tapi tipe dirancang agar 1:1 dengan model
Prisma saat migrasi. Semua uang = **integer rupiah**. Semua tanggal/waktu =
**ISO string**, timezone **Asia/Jakarta (WIB)**.

### company (`data/company.json` — objek tunggal)
```ts
interface Company {
  id: string;
  name: string;
  noWhatsapp: string;     // format internasional tanpa "+", mis. "628123456789"
  email: string;
  content: string;        // deskripsi / "tentang kami"
  alamat?: string;
  logo?: string;          // path/URL
  createdAt: string;
  updatedAt: string;
}
```

### users (admin) (`data/users.json`)
```ts
interface User {
  id: string;
  email: string;
  name: string;
  password: string;       // SELALU di-hash. JANGAN simpan plaintext.
  role: "admin";
  createdAt: string;
  updatedAt: string;
}
```

### fields / lapangan (`data/fields.json`)
```ts
type FieldState = "open" | "close" | "maintenance";

interface Field {
  id: string;
  nama: string;
  cabangOlahraga: string[];  // ["futsal","basket"] atau ["serbaguna"]
  state: FieldState;         // lihat "Arti state" di bawah
  deskripsi?: string;
  fasilitas?: string[];
  gambar?: string[];
  jamOperasional: { buka: string; tutup: string }; // "08:00" - "23:00"
  createdAt: string;
  updatedAt: string;
}
```

**Arti `state`:**
- `open`  = lapangan **tidak sedang disewa** (tersedia).
- `close` = lapangan **sedang disewa** (tersewa) — di-set otomatis saat admin
  approve booking yang sedang berlangsung.
- `maintenance` = dimatikan manual oleh admin, tidak bisa dibooking sama sekali.

> Ketersediaan **per slot** (tanggal + jam) tetap dihitung dari data booking
> (lihat catatan di bawah). `state` adalah status lapangan **saat ini** untuk
> ditampilkan, plus saklar `maintenance`.

### harga (`data/prices.json`)
Harga **diatur manual oleh admin** (CRUD penuh). Boleh banyak tarif per lapangan,
dengan **dua mode** (discriminated by `type`):
- `per_jam` — dikenakan `hargaPerJam` × durasi sewa.
- `paket` — harga tetap `hargaPaket` untuk durasi `durasiJam` (mis. "Paket 3 Jam",
  "Paket Malam"). Boleh dibatasi rentang jam (`jamMulai`/`jamSelesai`).

```ts
type PriceType = "per_jam" | "paket";

interface PriceBase {
  id: string;
  fieldId: string;          // FK -> Field.id
  label?: string;           // mis. "Weekday", "Weekend", "Paket Malam"
  hariBerlaku?: number[];   // 0-6 (Minggu..Sabtu); kosong = semua hari
  jamMulai?: string;        // opsional, batas rentang jam berlakunya tarif
  jamSelesai?: string;
  createdAt: string;
  updatedAt: string;
}
interface HourlyPrice extends PriceBase {
  type: "per_jam";
  hargaPerJam: number;      // rupiah per jam
}
interface PackagePrice extends PriceBase {
  type: "paket";
  hargaPaket: number;       // rupiah, harga tetap satu paket
  durasiJam: number;        // durasi paket dalam jam (mis. 3)
}
type Price = HourlyPrice | PackagePrice;
```

> Disimpan flat di JSON (cocok 1:1 dengan satu tabel Prisma berkolom nullable +
> enum `type`). Pemilihan tarif untuk menghitung `totalBayar` dilakukan di Fase 2.

### bookings (`data/bookings.json`)
```ts
type BookingStatus = "pending" | "approved" | "rejected" | "cancelled" | "expired";

interface Booking {
  id: string;
  nomorBooking: string;     // kode unik, mis. "BK-20260618-A1B2"
  fieldId: string;          // FK -> Field.id
  customerNama: string;
  customerWhatsapp: string;
  status: BookingStatus;
  detail: BookingDetail;    // fase JSON: di-embed. Fase Prisma: tabel terpisah.
  approvedBy?: string;      // User.id
  approvedAt?: string;
  expiresAt: string;        // createdAt + 30 menit (untuk auto-expire pending)
  createdAt: string;
  updatedAt: string;
}
```

### booking_details
```ts
type PaymentStatus = "belum_bayar" | "menunggu_konfirmasi" | "lunas" | "gagal";

interface BookingDetail {
  id: string;
  bookingId: string;        // FK -> Booking.id
  namaLapangan: string;     // snapshot nama saat booking
  tanggal: string;          // "2026-06-20"
  jamMulai: string;         // "10:00"
  jamSelesai: string;       // "12:00"
  durasiJam: number;        // 2
  totalBayar: number;       // rupiah
  statusPembayaran: PaymentStatus;
}
```

> **Catatan ketersediaan & masa berlaku pending:**
> - Sebuah slot dianggap **terisi** bila ada booking pada `fieldId` + `tanggal` +
>   rentang jam yang sama dengan status `pending` atau `approved`.
> - Booking `pending` menahan slot selama **30 menit** (`expiresAt`). Jika belum
>   di-approve sampai lewat 30 menit, statusnya jadi `expired` dan slot dilepas.
> - Lapangan dengan `state` = `maintenance` tidak bisa dibooking sama sekali.

---

## 5. Alur Customer

1. Buka website → lihat info perusahaan + daftar lapangan.
2. Pilih lapangan & tanggal → sistem menampilkan slot jam yang masih kosong.
3. Isi form booking: nama, nomor WhatsApp, pilih slot jam.
4. Sistem membuat `Booking` (status `pending`, `expiresAt` = +30 menit,
   pembayaran `menunggu_konfirmasi`), meng-generate `nomorBooking` + **QR code**
   berisi nomor booking.
5. Customer diarahkan ke WhatsApp perusahaan (`https://wa.me/<noWhatsapp>?text=...`)
   sambil menampilkan QR & nomor booking untuk konfirmasi pembayaran.
6. Slot ditahan (`pending`) maksimal 30 menit sampai admin approve atau `expired`.

---

## 6. Alur Admin

1. Login (`/admin/login`).
2. Lihat **dashboard statistik** & **laporan** (harian / bulanan / tahunan).
3. Cari booking berdasarkan **nomor booking** → **approve** atau **reject**.
4. Saat approve: `status` → `approved`, `statusPembayaran` → `lunas`, slot menjadi
   tersewa, dan `field.state` di-set `close` selama booking berlangsung.
5. Manajemen lapangan: CRUD + ubah `state` (termasuk `maintenance`).
6. Manajemen harga: CRUD per lapangan, **diatur manual**.
7. Edit info perusahaan (nomor WhatsApp, email, deskripsi, logo).

---

## 7. Dashboard & Laporan

**Dashboard ringkas:**
- Total booking (hari ini / minggu ini / bulan ini)
- Jumlah booking per status (pending / approved / rejected / expired)
- Estimasi pendapatan dari booking `lunas`
- Lapangan paling sering disewa
- Jumlah lapangan per `state` (open / close / maintenance)
- Booking terbaru (tabel ringkas)

**Laporan periodik (`/admin/reports`):**
- **Harian** — daftar & rekap booking + pendapatan per hari.
- **Bulanan** — rekap per bulan (jumlah booking, pendapatan, lapangan terlaris).
- **Tahunan / akhir tahun** — rekap satu tahun penuh, termasuk **periode puncak**
  (bulan/hari tersibuk) dan total pendapatan tahunan.
- Idealnya bisa difilter rentang tanggal & per lapangan, serta diekspor (opsional).

---

## 8. Konvensi Kode

- Nama variabel/fungsi/tipe: **bahasa Inggris**. Teks UI: boleh **Indonesia**.
- Komponen: PascalCase. File util/lib: camelCase. Route folder: kebab-case bila perlu.
- Server-side data fetching lewat Server Components / route handlers, bukan dari client.
- Validasi semua input (form & API) dengan **Zod** di `lib/validation.ts`.
- ID di-generate dengan `crypto.randomUUID()`.
- Format uang untuk tampilan: `Intl.NumberFormat("id-ID", { style:"currency", currency:"IDR" })`.
- Jangan pakai `any`. Aktifkan strict TypeScript.

---

## 9. Keamanan

- Password **selalu di-hash** (bcrypt). Jangan pernah simpan/log plaintext.
- Session admin pakai **cookie httpOnly**; route `/admin/*` dan `/api/*` sensitif
  dilindungi `proxy.ts` (Next 16 me-rename `middleware.ts` → `proxy.ts`).
- Jangan commit kredensial nyata. Gunakan `.env` untuk secret.
- Validasi & sanitasi semua input customer (anti-injection, anti-XSS).
- Pertimbangkan rate-limit sederhana untuk endpoint login & create-booking.

---

## 10. Keputusan Final (sudah dikonfirmasi pemilik)

1. **Arti state:** `open` = lapangan tidak disewa (tersedia), `close` = sedang
   disewa. `maintenance` = dimatikan admin.
2. **Masa pending:** booking `pending` berlaku **30 menit**, lewat itu otomatis
   `expired` dan slot dilepas.
3. **Harga:** diatur **manual** oleh admin (CRUD penuh, boleh banyak tarif/lapangan).
   Mendukung **dua mode**: tarif **per jam** (`per_jam`) dan **paket** (`paket`,
   harga tetap untuk durasi tertentu — mis. paket 3 jam, paket malam). Lihat §4.
4. **Laporan admin:** tersedia laporan **harian, bulanan, dan tahunan** (rekap
   akhir tahun + periode puncak).
5. **Database (nanti):** memakai ORM **Prisma** saat migrasi.
6. **Granularitas booking:** **per-slot** — satu lapangan boleh punya beberapa
   booking dalam satu hari **asalkan jamnya berbeda** (tidak saling tumpang tindih).
   `state` mencerminkan status lapangan saat ini.

### Masih perlu dikonfirmasi
- _(tidak ada — semua keputusan kunci sudah dikonfirmasi.)_

---

## 11. Aturan Kerja

- **Simpan data di JSON dulu.** Migrasi ke database (memakai **Prisma**) **hanya**
  dilakukan saat pemilik memerintahkan secara eksplisit.
- Akses data **selalu** lewat lapisan `lib/db/*` agar migrasi mudah.
- **Jika ada yang ambigu, tanyakan** — jangan berasumsi diam-diam pada keputusan penting.
- Ikuti rencana pengembangan bertahap di `AGENTS.md`.
- Patuhi aturan Next.js di `AGENTS.md` (baca dokumentasi di `node_modules` dulu).