#!/usr/bin/env node
// Checks every output the way a parser would see it (D-044). The checks live
// in core/checks.mjs.
//
// Usage: node scripts/check-outputs.mjs [--data <folder>] [--skip-send]

import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { resolveDataDir } from "../src/lib/paths.mjs";
import { checkOutputs, formatChecks } from "../core/checks.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const dataDir = resolveDataDir(args.includes("--data") ? args[args.indexOf("--data") + 1] : undefined);

const result = await checkOutputs({ root, dataDir, skipSend: args.includes("--skip-send") });
if (!result.lines.length && result.errors.length) {
  console.error(result.errors.join("\n"));
  process.exit(1);
}
console.log(formatChecks(result));
process.exit(result.ok ? 0 : 1);
