/**
 * Repository harga (`data/prices.json`). Harga diatur manual oleh admin,
 * boleh banyak tarif per lapangan.
 */
import type { Price } from "../types";
import { newId, nowIso } from "../utils";
import type { PriceCreateInput, PriceUpdateInput } from "../validation";
import { readCollection, withFileLock, writeJson } from "./json-store";

const FILE = "prices.json";

export function listPrices(): Promise<Price[]> {
  return readCollection<Price>(FILE);
}

export async function listPricesByField(fieldId: string): Promise<Price[]> {
  const prices = await listPrices();
  return prices.filter((p) => p.fieldId === fieldId);
}

export async function getPriceById(id: string): Promise<Price | null> {
  const prices = await listPrices();
  return prices.find((p) => p.id === id) ?? null;
}

export function createPrice(input: PriceCreateInput): Promise<Price> {
  return withFileLock(FILE, async () => {
    const prices = await readCollection<Price>(FILE);
    const now = nowIso();
    const price: Price = {
      id: newId(),
      ...input,
      createdAt: now,
      updatedAt: now,
    };
    prices.push(price);
    await writeJson(FILE, prices);
    return price;
  });
}

/**
 * Ganti definisi tarif. `input` adalah objek tarif lengkap (per_jam atau paket);
 * field penanda mode di-rebuild bersih agar tidak ada sisa field mode lama.
 * `id`, `fieldId`, dan `createdAt` lama dipertahankan.
 */
export function updatePrice(
  id: string,
  input: PriceUpdateInput,
): Promise<Price | null> {
  return withFileLock(FILE, async () => {
    const prices = await readCollection<Price>(FILE);
    const idx = prices.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    const existing = prices[idx];
    const updated: Price = {
      ...input,
      id: existing.id,
      fieldId: existing.fieldId,
      createdAt: existing.createdAt,
      updatedAt: nowIso(),
    };
    prices[idx] = updated;
    await writeJson(FILE, prices);
    return updated;
  });
}

/** Hapus harga. Mengembalikan `true` bila ada yang terhapus. */
export function deletePrice(id: string): Promise<boolean> {
  return withFileLock(FILE, async () => {
    const prices = await readCollection<Price>(FILE);
    const next = prices.filter((p) => p.id !== id);
    if (next.length === prices.length) return false;
    await writeJson(FILE, next);
    return true;
  });
}

/** Hapus semua harga milik satu lapangan (dipakai saat lapangan dihapus). */
export function deletePricesByField(fieldId: string): Promise<number> {
  return withFileLock(FILE, async () => {
    const prices = await readCollection<Price>(FILE);
    const next = prices.filter((p) => p.fieldId !== fieldId);
    const removed = prices.length - next.length;
    if (removed > 0) await writeJson(FILE, next);
    return removed;
  });
}
