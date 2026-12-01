// Printing and reading PDFs. Shared by the export, the output checks and the
// editor's page map (D-040: measure by printing, don't approximate).

import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// CHROME_PATH wins; otherwise the usual macOS and Linux install locations.
const CHROME_CANDIDATES = [
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/google-chrome-stable",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
];
export const chromePath = () => process.env.CHROME_PATH ?? CHROME_CANDIDATES.find((p) => existsSync(p)) ?? CHROME_CANDIDATES[0];

/**
 * Prints a URL to a PDF with headless Chrome. Async on purpose: callers often
 * serve the page from the same process, and a blocking spawn would stop that
 * server from answering Chrome.
 */
export function printPdf(url, out) {
  const chrome = chromePath();
  if (!existsSync(chrome)) return Promise.reject(new Error(`Chrome not found at ${chrome}. Set CHROME_PATH.`));
  return new Promise((ok, fail) => {
    const child = spawn(
      chrome,
      ["--headless=new", "--disable-gpu", "--no-pdf-header-footer", "--virtual-time-budget=8000", "--generate-pdf-document-outline", `--print-to-pdf=${out}`, url],
      { stdio: "ignore" },
    );
    const timer = setTimeout(() => child.kill(), 60_000);
    child.on("exit", (code) => {
      clearTimeout(timer);
      code === 0 && existsSync(out) ? ok() : fail(new Error(`Chrome couldn't print ${url}`));
    });
  });
}

const pdfjs = () => import("pdfjs-dist/legacy/build/pdf.mjs");

async function openPdf(file) {
  const { getDocument } = await pdfjs();
  return getDocument({ data: new Uint8Array(readFileSync(file)), verbosity: 0, useSystemFonts: true, disableFontFace: true }).promise;
}

/** All text, pages joined, in content-stream order (what most parsers read). */
export async function pdfText(file) {
  const doc = await openPdf(file);
  const pages = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const content = await (await doc.getPage(i)).getTextContent();
    pages.push(content.items.map((it) => it.str + (it.hasEOL ? "\n" : "")).join(""));
  }
  return { text: pages.join("\n"), pages: doc.numPages };
}

/**
 * Where each page starts: the first text on every page after the first.
 * The editor matches these against the page's blocks to draw page breaks.
 */
export async function pageMap(file) {
  const doc = await openPdf(file);
  const starts = [];
  for (let i = 2; i <= doc.numPages; i++) {
    const content = await (await doc.getPage(i)).getTextContent();
    const first = content.items.find((it) => it.str.trim());
    starts.push({ page: i, text: first ? first.str.trim() : "" });
  }
  return { pages: doc.numPages, starts };
}

/** Prints a URL to a temporary PDF and returns its page map. */
export async function printPageMap(url) {
  const dir = mkdtempSync(join(tmpdir(), "cvcraft-pages-"));
  try {
    const out = join(dir, "page.pdf");
    await printPdf(url, out);
    return await pageMap(out);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
