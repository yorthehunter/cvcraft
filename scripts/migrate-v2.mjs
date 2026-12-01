#!/usr/bin/env node
// One-time migration to section model v2 (D-068): the variant section type
// "work" is renamed "experience". Safe to run twice; writes only what changes.
//
// Usage: node scripts/migrate-v2.mjs [--data <folder>]

import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { loadData, saveData } from "../core/storage.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const dataDir = resolve(args.includes("--data") ? args[args.indexOf("--data") + 1] : process.env.CVCRAFT_DATA ?? join(root, "..", "cvcraft-data"));

const data = loadData(dataDir);
const variants = {};
for (const { fileId, value } of data.variants) {
  if (!value) continue;
  variants[fileId] = { ...value, sections: value.sections.map((s) => (s.type === "work" ? { ...s, type: "experience" } : s)) };
}
const written = saveData(dataDir, { variants });
console.log(`${dataDir}: ${written.length ? `migrated ${written.join(", ")}` : "already on v2"}`);
