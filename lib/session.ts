/**
 * Integrasi session dengan cookie httpOnly (server-only; memakai `next/headers`).
 * Logika tanda tangan token ada di `lib/auth.ts` (murni, dipakai juga oleh proxy).
 */
import { cookies } from "next/headers";

import {
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  signSession,
  verifySession,
} from "./auth";
import { getUserById } from "./db/users";
import type { User } from "./types";

/** Set cookie session untuk `userId`. */
export async function createUserSession(userId: string): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, signSession(userId), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

/** Hapus cookie session (logout). */
export async function destroyUserSession(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

/**
 * User admin yang sedang login berdasarkan cookie session, atau `null`.
 * Memverifikasi tanda tangan + masa berlaku, lalu memuat user dari repository.
 */
export async function getCurrentUser(): Promise<User | null> {
  const store = await cookies();
  const payload = verifySession(store.get(SESSION_COOKIE)?.value);
  if (!payload) return null;
  return getUserById(payload.sub);
}
