/**
 * Lapisan penyimpanan JSON yang aman (fase awal sebelum migrasi Prisma).
 *
 * Fitur:
 * - Atomic write: tulis ke file sementara lalu `rename` (mengganti isi secara atomik).
 * - Toleran file kosong/hilang: mengembalikan nilai fallback, bukan melempar error.
 * - Mutex per-file: menserialkan operasi read-modify-write agar tidak terjadi
 *   race condition antar request (mis. dua booking bersamaan).
 *
 * Hanya dipakai oleh repository di `lib/db/*`. JANGAN diakses langsung dari
 * komponen atau route handler (lihat CLAUDE.md §3).
 */
import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

const DATA_DIR = path.join(process.cwd(), "data");

function filePath(fileName: string): string {
  return path.join(DATA_DIR, fileName);
}

// --- Mutex per-file ---------------------------------------------------------

const locks = new Map<string, Promise<unknown>>();

/**
 * Jalankan `fn` dengan kunci eksklusif untuk `fileName`. Operasi pada file yang
 * sama dijalankan berurutan; file berbeda tetap paralel.
 */
export function withFileLock<T>(
  fileName: string,
  fn: () => Promise<T>,
): Promise<T> {
  const prev = locks.get(fileName) ?? Promise.resolve();
  const next = prev.then(fn, fn);
  // Simpan rantai (abaikan hasil/eror) agar operasi berikutnya menunggu.
  locks.set(
    fileName,
    next.then(
      () => undefined,
      () => undefined,
    ),
  );
  return next;
}

// --- Baca -------------------------------------------------------------------

async function readRaw(fileName: string): Promise<string | null> {
  try {
    return await readFile(filePath(fileName), "utf8");
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw err;
  }
}

/** Baca koleksi (array). Mengembalikan `[]` bila file hilang/kosong. */
export async function readCollection<T>(fileName: string): Promise<T[]> {
  const raw = await readRaw(fileName);
  if (raw === null || raw.trim() === "") return [];
  const parsed = JSON.parse(raw) as unknown;
  if (!Array.isArray(parsed)) {
    throw new Error(`Data di ${fileName} bukan array JSON yang valid`);
  }
  return parsed as T[];
}

/** Baca objek tunggal. Mengembalikan `null` bila file hilang/kosong. */
export async function readSingle<T>(fileName: string): Promise<T | null> {
  const raw = await readRaw(fileName);
  if (raw === null || raw.trim() === "") return null;
  return JSON.parse(raw) as T;
}

// --- Tulis (atomic) ---------------------------------------------------------

/** Tulis data ke `fileName` secara atomik (pretty-printed). */
export async function writeJson(fileName: string, data: unknown): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
  const tmp = filePath(`.${fileName}.${randomUUID()}.tmp`);
  const content = JSON.stringify(data, null, 2) + "\n";
  await writeFile(tmp, content, "utf8");
  await rename(tmp, filePath(fileName));
}
