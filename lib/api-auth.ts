/**
 * Guard untuk route handler admin. Pakai di awal setiap handler sensitif:
 *
 *   const auth = await requireAdmin();
 *   if (auth instanceof Response) return auth;
 *   const user = auth; // User admin yang login
 */
import { getCurrentUser } from "./session";
import type { User } from "./types";

export async function requireAdmin(): Promise<User | Response> {
  const user = await getCurrentUser();
  if (!user) {
    return Response.json({ error: "Tidak terautentikasi" }, { status: 401 });
  }
  return user;
}
