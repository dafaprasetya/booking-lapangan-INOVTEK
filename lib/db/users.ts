/**
 * Repository user admin (`data/users.json`).
 *
 * Catatan: `password` yang masuk ke `createUser` SUDAH berupa hash
 * (pemanggil meng-hash lewat `lib/auth`). Repository tidak menyentuh plaintext.
 */
import type { User } from "../types";
import { newId, nowIso } from "../utils";
import { readCollection, withFileLock, writeJson } from "./json-store";

const FILE = "users.json";

export function listUsers(): Promise<User[]> {
  return readCollection<User>(FILE);
}

export async function getUserById(id: string): Promise<User | null> {
  const users = await listUsers();
  return users.find((u) => u.id === id) ?? null;
}

export async function getUserByEmail(email: string): Promise<User | null> {
  const target = email.trim().toLowerCase();
  const users = await listUsers();
  return users.find((u) => u.email.toLowerCase() === target) ?? null;
}

interface CreateUserInput {
  email: string;
  name: string;
  /** Sudah di-hash. */
  password: string;
}

export function createUser(input: CreateUserInput): Promise<User> {
  return withFileLock(FILE, async () => {
    const users = await readCollection<User>(FILE);
    const email = input.email.trim().toLowerCase();
    if (users.some((u) => u.email.toLowerCase() === email)) {
      throw new Error(`Email ${email} sudah terdaftar`);
    }
    const now = nowIso();
    const user: User = {
      id: newId(),
      email,
      name: input.name,
      password: input.password,
      role: "admin",
      createdAt: now,
      updatedAt: now,
    };
    users.push(user);
    await writeJson(FILE, users);
    return user;
  });
}
