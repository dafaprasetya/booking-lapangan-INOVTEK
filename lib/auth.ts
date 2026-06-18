/**
 * Utilitas autentikasi (murni — TANPA import `next/*` agar aman dipakai di
 * `proxy.ts`, route handler, maupun server component).
 *
 * - Hashing password: bcrypt.
 * - Session: token ringkas bertanda tangan HMAC-SHA256 `<payload>.<sig>`,
 *   disimpan di cookie httpOnly. Integrasi cookie ada di `lib/session.ts`.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

import bcrypt from "bcryptjs";

const SALT_ROUNDS = 12;

/** Nama cookie session admin. */
export const SESSION_COOKIE = "admin_session";
/** Masa berlaku session (detik). */
export const SESSION_MAX_AGE = 60 * 60 * 8; // 8 jam

export interface SessionPayload {
  /** User.id */
  sub: string;
  /** Epoch detik kedaluwarsa. */
  exp: number;
}

// --- Password ---------------------------------------------------------------

/** Hash password plaintext. JANGAN pernah menyimpan/melog plaintext. */
export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, SALT_ROUNDS);
}

/** Verifikasi password plaintext terhadap hash tersimpan. */
export function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

// --- Session token ----------------------------------------------------------

function getSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    throw new Error(
      "SESSION_SECRET belum diset. Salin .env.example ke .env dan isi nilainya.",
    );
  }
  return secret;
}

function sign(body: string): string {
  return createHmac("sha256", getSecret()).update(body).digest("base64url");
}

/** Buat token session untuk `userId`. */
export function signSession(userId: string, now: number = Date.now()): string {
  const payload: SessionPayload = {
    sub: userId,
    exp: Math.floor(now / 1000) + SESSION_MAX_AGE,
  };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${sign(body)}`;
}

/**
 * Verifikasi token. Mengembalikan payload bila tanda tangan valid & belum
 * kedaluwarsa, atau `null`. Perbandingan tanda tangan timing-safe.
 */
export function verifySession(
  token: string | undefined | null,
  now: number = Date.now(),
): SessionPayload | null {
  if (!token) return null;
  const dot = token.indexOf(".");
  if (dot <= 0) return null;
  const body = token.slice(0, dot);
  const sig = token.slice(dot + 1);

  const expected = sign(body);
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  let payload: SessionPayload;
  try {
    payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (typeof payload.sub !== "string" || typeof payload.exp !== "number") {
    return null;
  }
  if (payload.exp * 1000 < now) return null;
  return payload;
}
