/**
 * Proxy (pengganti `middleware` di Next.js 16) — proteksi route `/admin/*`.
 *
 * Berjalan di runtime Node.js, jadi verifikasi tanda tangan token (HMAC via
 * `node:crypto` di `lib/auth`) bisa dilakukan langsung di sini.
 */
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { SESSION_COOKIE, verifySession } from "@/lib/auth";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isLoginPage = pathname === "/admin/login";
  const session = verifySession(request.cookies.get(SESSION_COOKIE)?.value);

  // Belum login & bukan halaman login -> arahkan ke login (bawa tujuan asal).
  if (!session && !isLoginPage) {
    const url = new URL("/admin/login", request.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  // Sudah login tapi membuka halaman login -> langsung ke dashboard.
  if (session && isLoginPage) {
    return NextResponse.redirect(new URL("/admin", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: "/admin/:path*",
};
