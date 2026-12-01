#!/usr/bin/env node
// Produces every output, then checks them. The steps live in core/export.mjs.
//
//   public build → dist/            web pages + downloadable PDF/.docx, no private fields (deployable)
//   send build   → send/<variant>/  PDF/.docx with private fields, for sending directly (never published)
//
// PDFs are printed by headless Chrome from the built pages (D-015). Set
// CHROME_PATH if Chrome isn't in a usual macOS or Linux location.
//
// Usage: node scripts/export.mjs [--data <folder>] [--skip-send]

import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { resolveDataDir } from "../src/lib/paths.mjs";
import { runExport } from "../core/export.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const dataDir = resolveDataDir(args.includes("--data") ? args[args.indexOf("--data") + 1] : undefined);

const result = await runExport({ root, dataDir, skipSend: args.includes("--skip-send"), log: (line) => console.log(line) });
process.exit(result.ok ? 0 : 1);
