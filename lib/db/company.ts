/**
 * Repository data perusahaan (objek tunggal di `data/company.json`).
 */
import type { Company } from "../types";
import { newId, nowIso } from "../utils";
import type { CompanyUpdateInput } from "../validation";
import { readSingle, withFileLock, writeJson } from "./json-store";

const FILE = "company.json";

/** Ambil info perusahaan, atau `null` bila belum diset. */
export function getCompany(): Promise<Company | null> {
  return readSingle<Company>(FILE);
}

/**
 * Buat/timpa info perusahaan. Karena hanya ada satu, fungsi ini meng-upsert:
 * mempertahankan `id`/`createdAt` lama bila ada.
 */
export function saveCompany(input: CompanyUpdateInput): Promise<Company> {
  return withFileLock(FILE, async () => {
    const existing = await readSingle<Company>(FILE);
    const now = nowIso();
    const company: Company = {
      id: existing?.id ?? newId(),
      createdAt: existing?.createdAt ?? now,
      ...input,
      updatedAt: now,
    };
    await writeJson(FILE, company);
    return company;
  });
}
