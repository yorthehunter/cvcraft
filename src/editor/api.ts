// Client for the dev API (core/dev-api.mjs).
import type { Library, Variant } from "../lib/resume";

export type Issue = { file: string; path: string; message: string };
export type Issues = { errors: Issue[]; warnings: Issue[]; info: Issue[] };
export type Variants = Record<string, Variant>;
export type SaveResult = Issues & { ok: boolean; status: number; written?: string[]; error?: string };

const HEADERS = { "X-CVCraft": "1", "Content-Type": "application/json" };
const API = "/__cvcraft/api";

export async function fetchData(): Promise<{ library: Library; variants: Variants }> {
  const r = await fetch(`${API}/data`, { headers: HEADERS });
  if (!r.ok) throw new Error(`Couldn't load data (${r.status})`);
  return r.json();
}

/** Validates, then writes. A 422 means invalid: nothing was written. */
export async function saveData(changes: { library?: Library; variants?: Variants }): Promise<SaveResult> {
  const r = await fetch(`${API}/data`, { method: "PUT", headers: HEADERS, body: JSON.stringify(changes) });
  const body = await r.json().catch(() => ({}));
  return { errors: [], warnings: [], info: [], ...body, ok: r.ok && body.ok !== false, status: r.status };
}
