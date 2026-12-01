#!/usr/bin/env node
// Validates a CVCraft data folder. The checks live in core/validate.mjs.
//
// Usage:
//   node scripts/validate.mjs                  # uses $CVCRAFT_DATA, ../cvcraft-data, or the sample if that's missing
//   node scripts/validate.mjs --data sample-data

import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { resolveDataDir } from "../src/lib/paths.mjs";
import { loadData } from "../core/storage.mjs";
import { validateData, formatValidation } from "../core/validate.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const argIndex = process.argv.indexOf("--data");
const dataDir = resolveDataDir(argIndex > -1 ? process.argv[argIndex + 1] : undefined);

let data;
try {
  data = loadData(dataDir);
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
const result = validateData(data, { schemasDir: join(root, "schemas") });
console.log(formatValidation(result, dataDir));
process.exit(result.errors.length ? 1 : 0);
