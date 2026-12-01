// Storage interface (D-012), file implementation. The editor, validation and
// export all go through load/save here, so a database could replace files later.
//
// Files: library.json, variants/<id>.json, contact.private.json (optional).
// Writes are atomic (temp file + rename) and use one stable JSON format, so a
// save that changes nothing rewrites nothing, and a small edit is a small diff.

import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";

/**
 * @typedef {{
 *   library: any | null,
 *   variants: { file: string, fileId: string, value: any | null }[],
 *   contactPrivate: any | null | undefined,   // undefined = no file; null = unreadable
 *   readErrors: { file: string, message: string }[],
 * }} CvData
 */

const readJson = (path, file, readErrors) => {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (e) {
    readErrors.push({ file, message: `can't read JSON (${e.message})` });
    return null;
  }
};

/** @returns {CvData} */
export function loadData(dataDir) {
  if (!existsSync(dataDir)) throw new Error(`Data folder not found: ${dataDir}`);
  const readErrors = [];
  const library = readJson(join(dataDir, "library.json"), "library.json", readErrors);
  const variantDir = join(dataDir, "variants");
  const variants = (existsSync(variantDir) ? readdirSync(variantDir).filter((f) => f.endsWith(".json")).sort() : []).map((f) => ({
    file: `variants/${f}`,
    fileId: basename(f, ".json"),
    value: readJson(join(variantDir, f), `variants/${f}`, readErrors),
  }));
  const contactPath = join(dataDir, "contact.private.json");
  const contactPrivate = existsSync(contactPath) ? readJson(contactPath, "contact.private.json", readErrors) : undefined;
  return { library, variants, contactPrivate, readErrors };
}

/**
 * Returns a copy of `data` with the given library and/or variants replaced.
 * `variants` is { [id]: value }; ids not on disk are added as new files.
 */
export function mergeData(data, { library, variants } = {}) {
  const merged = { ...data, variants: [...data.variants] };
  if (library !== undefined) merged.library = library;
  for (const [id, value] of Object.entries(variants ?? {})) {
    const i = merged.variants.findIndex((v) => v.fileId === id);
    const entry = { file: `variants/${id}.json`, fileId: id, value };
    if (i >= 0) merged.variants[i] = entry;
    else merged.variants.push(entry);
  }
  merged.variants.sort((a, b) => a.file.localeCompare(b.file));
  return merged;
}

/**
 * Writes the library and/or variants. Only files whose formatted content
 * changed are written. Returns the data-relative paths written.
 */
export function saveData(dataDir, { library, variants } = {}) {
  const written = [];
  const write = (rel, value) => {
    const path = join(dataDir, rel);
    const text = formatJson(value);
    if (existsSync(path) && readFileSync(path, "utf8") === text) return;
    mkdirSync(join(path, ".."), { recursive: true });
    const tmp = `${path}.tmp-${process.pid}`;
    writeFileSync(tmp, text);
    renameSync(tmp, path);
    written.push(rel);
  };
  if (library !== undefined) write("library.json", library);
  for (const [id, value] of Object.entries(variants ?? {})) {
    if (!/^[a-z0-9][a-z0-9.-]*$/.test(id)) throw new Error(`Invalid variant id "${id}"`);
    write(`variants/${id}.json`, value);
  }
  return written;
}

/**
 * Stable, readable JSON: 2-space indent; an object or array goes on one line
 * when that line fits within `width` characters, otherwise it's expanded.
 * Exception: an object whose values are all plain (strings, numbers, booleans)
 * always stays on one line, so a bullet ({ id, text }) is one line however
 * long its text, and editing it is a one-line diff. Ends with a newline.
 */
export function formatJson(value, width = 120) {
  const isPlainObject = (v) =>
    v && typeof v === "object" && !Array.isArray(v) && Object.values(v).every((x) => x === null || typeof x !== "object");
  const inline = (v) => {
    if (Array.isArray(v)) return v.length ? `[${v.map(inline).join(", ")}]` : "[]";
    if (v && typeof v === "object") {
      const entries = Object.entries(v);
      return entries.length ? `{ ${entries.map(([k, x]) => `${JSON.stringify(k)}: ${inline(x)}`).join(", ")} }` : "{}";
    }
    return JSON.stringify(v);
  };
  const fmt = (v, indent, prefix) => {
    if (v === null || typeof v !== "object") return JSON.stringify(v);
    const one = inline(v);
    if (indent.length + prefix.length + one.length <= width || isPlainObject(v)) return one;
    const inner = indent + "  ";
    if (Array.isArray(v)) return `[\n${v.map((x) => inner + fmt(x, inner, "")).join(",\n")}\n${indent}]`;
    const lines = Object.entries(v).map(([k, x]) => {
      const key = `${JSON.stringify(k)}: `;
      return inner + key + fmt(x, inner, key);
    });
    return `{\n${lines.join(",\n")}\n${indent}}`;
  };
  return fmt(value, "", "") + "\n";
}
