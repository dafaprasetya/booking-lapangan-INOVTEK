/**
 * Seed data contoh untuk pengembangan.
 *
 *   npm run seed
 *
 * Idempoten: koleksi di-reset dulu, lalu data dibuat lewat lapisan `lib/db/*`
 * (sekaligus memverifikasi repository berjalan). Kredensial di sini adalah
 * default DEV — `data/*.json` di-gitignore, jangan dipakai di produksi.
 */
import { writeFile } from "node:fs/promises";
import path from "node:path";

import { hashPassword } from "../lib/auth";
import { saveCompany } from "../lib/db/company";
import { createUser } from "../lib/db/users";
import { createField } from "../lib/db/fields";
import { createPrice } from "../lib/db/prices";

const DATA_DIR = path.join(process.cwd(), "data");

const WEEKDAY = [1, 2, 3, 4, 5];
const WEEKEND = [0, 6];

const ADMIN = { email: "admin@lapangan.test", name: "Admin", password: "admin12345" };

async function resetCollections() {
  await Promise.all(
    ["users.json", "fields.json", "prices.json", "bookings.json"].map((f) =>
      writeFile(path.join(DATA_DIR, f), "[]\n", "utf8"),
    ),
  );
}

async function main() {
  await resetCollections();

  await saveCompany({
    name: "Lapangan Serbaguna Jaya",
    noWhatsapp: "628123456789",
    email: "kontak@lapanganjaya.test",
    content:
      "Penyewaan lapangan serbaguna untuk futsal, basket, voli, badminton, " +
      "hingga acara seni pertunjukan. Booking online, konfirmasi via WhatsApp.",
    alamat: "Jl. Olahraga No. 1, Jakarta",
  });

  const admin = await createUser({
    email: ADMIN.email,
    name: ADMIN.name,
    password: await hashPassword(ADMIN.password),
  });

  const futsalA = await createField({
    nama: "Lapangan Futsal A",
    cabangOlahraga: ["futsal"],
    state: "open",
    deskripsi: "Lapangan futsal indoor lantai vinyl, pencahayaan terang.",
    fasilitas: ["Ruang ganti", "Toilet", "Parkir", "Tribun"],
    jamOperasional: { buka: "08:00", tutup: "23:00" },
  });

  const serbaguna = await createField({
    nama: "GOR Serbaguna Indoor",
    cabangOlahraga: ["futsal", "basket", "voli", "badminton"],
    state: "open",
    deskripsi: "Gedung serbaguna untuk berbagai cabang olahraga & acara.",
    fasilitas: ["AC", "Ruang ganti", "Sound system", "Parkir luas"],
    jamOperasional: { buka: "06:00", tutup: "22:00" },
  });

  const outdoor = await createField({
    nama: "Lapangan Outdoor Multifungsi",
    cabangOlahraga: ["sepak bola", "pencak silat", "seni pertunjukan"],
    state: "maintenance",
    deskripsi: "Lapangan terbuka untuk olahraga & pentas seni. Sedang perawatan.",
    fasilitas: ["Panggung", "Parkir", "Toilet"],
    jamOperasional: { buka: "07:00", tutup: "21:00" },
  });

  // Harga: campuran tarif per jam & paket (diatur manual oleh admin).
  // Futsal A — per jam weekday/weekend + paket hemat 3 jam.
  await createPrice({ type: "per_jam", fieldId: futsalA.id, label: "Weekday", hargaPerJam: 100_000, hariBerlaku: WEEKDAY });
  await createPrice({ type: "per_jam", fieldId: futsalA.id, label: "Weekend", hargaPerJam: 130_000, hariBerlaku: WEEKEND });
  await createPrice({ type: "paket", fieldId: futsalA.id, label: "Paket Hemat 3 Jam", hargaPaket: 270_000, durasiJam: 3 });

  // GOR Serbaguna — per jam + paket malam (rentang jam tertentu).
  await createPrice({ type: "per_jam", fieldId: serbaguna.id, label: "Weekday", hargaPerJam: 150_000, hariBerlaku: WEEKDAY });
  await createPrice({ type: "per_jam", fieldId: serbaguna.id, label: "Weekend", hargaPerJam: 200_000, hariBerlaku: WEEKEND });
  await createPrice({
    type: "paket",
    fieldId: serbaguna.id,
    label: "Paket Malam (18:00-22:00)",
    hargaPaket: 700_000,
    durasiJam: 4,
    jamMulai: "18:00",
    jamSelesai: "22:00",
  });

  // Outdoor — tarif per jam standar.
  await createPrice({ type: "per_jam", fieldId: outdoor.id, label: "Tarif standar", hargaPerJam: 175_000 });

  console.log("✓ Seed selesai.");
  console.log(`  - 1 perusahaan`);
  console.log(`  - 1 admin: ${admin.email} / ${ADMIN.password} (DEV)`);
  console.log(`  - 3 lapangan, 7 tarif (per jam + paket)`);
}

main().catch((err) => {
  console.error("✗ Seed gagal:", err);
  process.exit(1);
});
