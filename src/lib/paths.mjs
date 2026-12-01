// Where resume data comes from and which build this is.
// CVCRAFT_DATA: data folder. Default ../cvcraft-data (Brian's private data repo);
//   if that folder doesn't exist, the fictional sample in sample-data/ (D-074), so a
//   fresh clone runs with no setup. publish-site refuses to publish the sample.
// CVCRAFT_BUILD: "public" (default; no private fields) or "send" (adds them; never published).
import { existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

export const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
export const realDataDir = resolve(projectRoot, "..", "cvcraft-data");
export const sampleDataDir = resolve(projectRoot, "sample-data");

/**
 * The data folder to use: an explicit folder (a --data argument), else
 * $CVCRAFT_DATA, else ../cvcraft-data, else the sample. Explicit folders are
 * resolved against `base` and never replaced by the sample, even if missing.
 */
export function resolveDataDir(explicit, base = process.cwd()) {
  if (explicit) return resolve(base, explicit);
  if (process.env.CVCRAFT_DATA) return resolve(base, process.env.CVCRAFT_DATA);
  if (existsSync(realDataDir)) return realDataDir;
  // Once per process: Astro loads this module twice (config and pages).
  if (!globalThis.__cvcraftSampleWarned) {
    globalThis.__cvcraftSampleWarned = true;
    console.warn(`No resume data at ${realDataDir}: using the fictional sample in sample-data/. Set CVCRAFT_DATA to use your own folder.`);
  }
  return sampleDataDir;
}

export const dataDir = resolveDataDir(undefined, projectRoot);
export const buildKind = process.env.CVCRAFT_BUILD === "send" ? "send" : "public";
