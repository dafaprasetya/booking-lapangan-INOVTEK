/**
 * Generator nomor booking & QR code.
 *
 * Nomor booking: "BK-YYYYMMDD-XXXX" (tanggal WIB + sufiks acak).
 * QR berisi nomor booking (lihat alur customer di CLAUDE.md §5).
 */
import { randomInt } from "node:crypto";
import QRCode from "qrcode";

// Alfabet tanpa karakter ambigu (0/O, 1/I/L) agar mudah dibaca/ketik.
const SUFFIX_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function wibDateCompact(d: Date): string {
  // en-CA menghasilkan "YYYY-MM-DD"; ambil komponen tanggal di zona WIB.
  const ymd = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
  return ymd.replaceAll("-", "");
}

function randomSuffix(length = 4): string {
  let s = "";
  for (let i = 0; i < length; i += 1) {
    s += SUFFIX_ALPHABET[randomInt(SUFFIX_ALPHABET.length)];
  }
  return s;
}

/** Buat nomor booking unik, mis. "BK-20260618-A1B2". */
export function generateBookingCode(now: Date = new Date()): string {
  return `BK-${wibDateCompact(now)}-${randomSuffix()}`;
}

/** Render QR berisi `text` sebagai string SVG (bisa diinline di server component). */
export function bookingQrSvg(text: string): Promise<string> {
  return QRCode.toString(text, {
    type: "svg",
    margin: 1,
    errorCorrectionLevel: "M",
  });
}
