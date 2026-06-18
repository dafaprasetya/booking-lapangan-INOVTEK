/**
 * Repository lapangan (`data/fields.json`).
 */
import type { Field, FieldState } from "../types";
import { newId, nowIso } from "../utils";
import type { FieldCreateInput, FieldUpdateInput } from "../validation";
import { readCollection, withFileLock, writeJson } from "./json-store";

const FILE = "fields.json";

export function listFields(): Promise<Field[]> {
  return readCollection<Field>(FILE);
}

export async function getFieldById(id: string): Promise<Field | null> {
  const fields = await listFields();
  return fields.find((f) => f.id === id) ?? null;
}

export function createField(input: FieldCreateInput): Promise<Field> {
  return withFileLock(FILE, async () => {
    const fields = await readCollection<Field>(FILE);
    const now = nowIso();
    const field: Field = {
      id: newId(),
      ...input,
      createdAt: now,
      updatedAt: now,
    };
    fields.push(field);
    await writeJson(FILE, fields);
    return field;
  });
}

/** Update parsial. Mengembalikan field terbaru, atau `null` bila tidak ada. */
export function updateField(
  id: string,
  patch: FieldUpdateInput,
): Promise<Field | null> {
  return withFileLock(FILE, async () => {
    const fields = await readCollection<Field>(FILE);
    const idx = fields.findIndex((f) => f.id === id);
    if (idx === -1) return null;
    const updated: Field = {
      ...fields[idx],
      ...patch,
      id: fields[idx].id,
      createdAt: fields[idx].createdAt,
      updatedAt: nowIso(),
    };
    fields[idx] = updated;
    await writeJson(FILE, fields);
    return updated;
  });
}

/** Ubah hanya `state` lapangan (mis. set/lepas maintenance, kunci saat approve). */
export function setFieldState(
  id: string,
  state: FieldState,
): Promise<Field | null> {
  return updateField(id, { state });
}

/** Hapus lapangan. Mengembalikan `true` bila ada yang terhapus. */
export function deleteField(id: string): Promise<boolean> {
  return withFileLock(FILE, async () => {
    const fields = await readCollection<Field>(FILE);
    const next = fields.filter((f) => f.id !== id);
    if (next.length === fields.length) return false;
    await writeJson(FILE, next);
    return true;
  });
}
