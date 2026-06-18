/**
 * POST /api/auth/login — verifikasi kredensial admin & set cookie session.
 *
 * Pesan error sengaja generik (anti user-enumeration) + rate limit per IP.
 */
import type { NextRequest } from "next/server";

import { verifyPassword } from "@/lib/auth";
import { getUserByEmail } from "@/lib/db/users";
import { rateLimit } from "@/lib/rate-limit";
import { createUserSession } from "@/lib/session";
import { loginSchema } from "@/lib/validation";

const MAX_ATTEMPTS = 8;
const WINDOW_MS = 10 * 60 * 1000; // 10 menit

function clientIp(request: NextRequest): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local"
  );
}

export async function POST(request: NextRequest) {
  const limit = rateLimit(`login:${clientIp(request)}`, MAX_ATTEMPTS, WINDOW_MS);
  if (!limit.ok) {
    return Response.json(
      {
        error: `Terlalu banyak percobaan. Coba lagi dalam ${limit.retryAfter} detik.`,
      },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Body tidak valid" }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Email atau password tidak valid" },
      { status: 400 },
    );
  }

  const { email, password } = parsed.data;
  const user = await getUserByEmail(email);
  if (!user || !(await verifyPassword(password, user.password))) {
    return Response.json({ error: "Email atau password salah" }, { status: 401 });
  }

  await createUserSession(user.id);
  return Response.json({ ok: true });
}
