/**
 * Logika penghitungan harga (murni & isomorphic — dipakai server untuk
 * otoritas, dan client untuk menampilkan opsi tarif).
 *
 * Aturan (lihat keputusan pemilik di CLAUDE.md §10): untuk satu rentang
 * booking, tampilkan tarif `per_jam` (harga × durasi) dan paket yang cocok
 * (durasi == durasiJam, hari & rentang jam sesuai). Customer memilih salah satu.
 */
import type { Price } from "./types";
import { dayOfWeek, durationHours } from "./time";

export interface PriceOption {
  priceId: string;
  type: Price["type"];
  label: string;
  /** Durasi booking dalam jam. */
  durasiJam: number;
  /** Total rupiah untuk seluruh rentang. */
  total: number;
  /** Hanya untuk tampilan saat mode per_jam. */
  hargaPerJam?: number;
}

function dayMatches(price: Price, dow: number): boolean {
  return (
    !price.hariBerlaku ||
    price.hariBerlaku.length === 0 ||
    price.hariBerlaku.includes(dow)
  );
}

function windowMatches(
  price: Price,
  jamMulai: string,
  jamSelesai: string,
): boolean {
  if (!price.jamMulai || !price.jamSelesai) return true;
  return jamMulai >= price.jamMulai && jamSelesai <= price.jamSelesai;
}

/** Apakah tarif `price` berlaku untuk rentang booking ini? */
export function priceApplies(
  price: Price,
  tanggal: string,
  jamMulai: string,
  jamSelesai: string,
): boolean {
  if (durationHours(jamMulai, jamSelesai) <= 0) return false;
  if (!dayMatches(price, dayOfWeek(tanggal))) return false;
  if (!windowMatches(price, jamMulai, jamSelesai)) return false;
  if (price.type === "paket") {
    return durationHours(jamMulai, jamSelesai) === price.durasiJam;
  }
  return true;
}

/**
 * Total rupiah bila memakai `price` untuk rentang ini, atau `null` bila tarif
 * tidak berlaku. Dipakai server untuk memvalidasi & menghitung otoritatif.
 */
export function computeTotal(
  price: Price,
  tanggal: string,
  jamMulai: string,
  jamSelesai: string,
): number | null {
  if (!priceApplies(price, tanggal, jamMulai, jamSelesai)) return null;
  if (price.type === "per_jam") {
    return price.hargaPerJam * durationHours(jamMulai, jamSelesai);
  }
  return price.hargaPaket;
}

function toOption(
  price: Price,
  total: number,
  durasiJam: number,
): PriceOption {
  return {
    priceId: price.id,
    type: price.type,
    label: price.label ?? (price.type === "paket" ? "Paket" : "Tarif per jam"),
    durasiJam,
    total,
    hargaPerJam: price.type === "per_jam" ? price.hargaPerJam : undefined,
  };
}

/** Semua opsi tarif yang berlaku untuk rentang, diurut termurah lebih dulu. */
export function getPriceOptions(
  prices: Price[],
  tanggal: string,
  jamMulai: string,
  jamSelesai: string,
): PriceOption[] {
  const durasiJam = durationHours(jamMulai, jamSelesai);
  const options: PriceOption[] = [];
  for (const price of prices) {
    const total = computeTotal(price, tanggal, jamMulai, jamSelesai);
    if (total !== null) options.push(toOption(price, total, durasiJam));
  }
  return options.sort((a, b) => a.total - b.total);
}
