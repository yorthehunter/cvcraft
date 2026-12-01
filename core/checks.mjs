// Output checks as a function (D-044, M2a). Reads what the export produced:
//  1. Content and order: every PDF and .docx contains every block of its web
//     page, in order; no letter-spaced text; no tab characters inside .docx text.
//  2. Privacy: no private value anywhere in the public build; all of them in
//     every send file.
//  3. Page count per PDF.

import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join, extname, relative } from "node:path";
import { pdfText } from "./pdf.mjs";

const unescape = (s) =>
  s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
const stripTags = (s) => unescape(s.replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();
// Case-insensitive: CSS uppercases section headings, so the PDF holds "EXPERIENCE".
const squash = (s) => s.replace(/\s+/g, "").toLowerCase();

const docxText = async (file) => {
  const { default: mammoth } = await import("mammoth");
  return (await mammoth.extractRawText({ path: file })).value;
};

const blocksIn = (html) => {
  const re = /<(h1|h2|h3|h4|li|p)\b[^>]*>([\s\S]*?)<\/\1>|<span class="cv-dates"[^>]*>([\s\S]*?)<\/span>/g;
  return [...html.matchAll(re)].map((m) => stripTags(m[2] ?? m[3])).filter(Boolean);
};

/** The page's text blocks in document order: what every other output must contain. */
export function expectedBlocks(html) {
  return expectedBlockGroups(html).flat();
}

/**
 * Blocks grouped by reading flow. One group for single-column and ATS pages.
 * Two for two-column pages (header + main column, then side column): a PDF
 * writes each page's side column after that page's main column, so order is
 * checked within each column, not across them.
 */
export function expectedBlockGroups(html) {
  const start = html.search(/<main class="cv[\s"]/);
  if (start < 0) return [[]];
  const page = html.slice(start);
  const side = page.indexOf('<div class="cv-side">');
  if (side < 0) return [blocksIn(page)];
  return [blocksIn(page.slice(0, side)), blocksIn(page.slice(side))];
}

/**
 * The text with one block's words taken out (whitespace between its words may
 * differ in the extracted text, so it's matched word by word).
 */
function removeBlock(text, block) {
  const words = block.split(/\s+/).filter(Boolean).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!words.length) return text;
  const re = new RegExp(words.join("\\s*"), "i");
  return text.replace(re, " ");
}

/**
 * Checks each reading flow in order. Two-column pages: at a page break, a PDF
 * writes that page's side column between the two halves of a main-column
 * paragraph, so each column is checked against the text with the other
 * columns' blocks taken out. Order within a column stays strict.
 */
export function checkGroups(groups, text) {
  const missing = [];
  const outOfOrder = [];
  for (const [g, group] of groups.entries()) {
    let hay = text;
    if (groups.length > 1) for (const [o, other] of groups.entries()) if (o !== g) for (const b of other) hay = removeBlock(hay, b);
    const r = checkOrder(group, hay);
    missing.push(...r.missing);
    outOfOrder.push(...r.outOfOrder);
  }
  return { missing, outOfOrder };
}

/** Finds each block in order. Reports blocks that are missing or out of order. */
export function checkOrder(blocks, text) {
  const hay = squash(text);
  let cursor = 0;
  const missing = [];
  const outOfOrder = [];
  for (const b of blocks) {
    const needle = squash(b);
    const at = hay.indexOf(needle, cursor);
    if (at >= 0) cursor = at + needle.length;
    else if (hay.includes(needle)) outOfOrder.push(b);
    else missing.push(b);
  }
  return { missing, outOfOrder };
}

const walk = (dir) => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]));
const variantDirs = (dir) => (existsSync(dir) ? readdirSync(dir).filter((d) => !d.startsWith("_") && statSync(join(dir, d)).isDirectory()) : []);

/**
 * @param {{ root: string, dataDir: string, skipSend?: boolean }} opts
 * @returns {Promise<{ ok: boolean, lines: string[], errors: string[] }>}
 */
export async function checkOutputs({ root, dataDir, skipSend = false }) {
  const dist = join(root, "dist");
  const sendBuild = join(root, ".send-build");
  const sendOut = join(root, "send");
  const errors = [];
  const lines = [];
  const rel = (p) => relative(root, p);

  if (!existsSync(dist)) return { ok: false, lines, errors: ["No dist/ folder. Run the export first."] };

  const privatePath = join(dataDir, "contact.private.json");
  const privateValues = existsSync(privatePath)
    ? Object.entries(JSON.parse(readFileSync(privatePath, "utf8"))).filter(([k, v]) => !k.startsWith("$") && typeof v === "string").map(([k, v]) => ({ field: k, value: v }))
    : [];
  const containsPrivate = (text) =>
    privateValues.filter(({ value }) => {
      if (text.includes(value)) return true;
      const digits = value.replace(/\D/g, "");
      return digits.length >= 7 && text.replace(/\D/g, "").includes(digits);
    });

  // A tab character inside .docx text isn't a tab: Word shows a space and Google
  // Docs drops it. Tabs must be <w:tab/> elements.
  const checkDocxXml = (file, label) => {
    const r = spawnSync("unzip", ["-p", file, "word/document.xml"], { encoding: "utf8" });
    if (r.status !== 0) {
      errors.push(`${label}: couldn't read word/document.xml (${r.stderr.trim()})`);
      return false;
    }
    const literalTabs = (r.stdout.match(/<w:t(?:\s[^>]*)?>[^<]*\t[^<]*<\/w:t>/g) ?? []).length;
    if (literalTabs) errors.push(`${label}: ${literalTabs} literal tab character(s) inside text; use <w:tab/>`);
    return literalTabs === 0;
  };

  const checkFile = async (file, groups, label) => {
    const blocks = groups.flat();
    // A comparison against nothing would pass vacuously: treat it as a failure.
    if (!blocks.length) errors.push(`${label}: no resume content found in its page to compare against`);
    const isPdf = file.endsWith(".pdf");
    const xmlOk = isPdf || checkDocxXml(file, label);
    const { text, pages } = isPdf ? await pdfText(file) : { text: await docxText(file) };
    const { missing, outOfOrder } = checkGroups(groups, text);
    // Letter-spaced text ("E X P E R I E N C E") reads as separate letters to parsers.
    const spaced = [...new Set(text.match(/(?:\b\p{L} ){3,}\p{L}\b/gu) ?? [])];
    for (const s of spaced) errors.push(`${label}: letter-spaced text "${s}"`);
    const ok = blocks.length > 0 && !missing.length && !outOfOrder.length && !spaced.length && xmlOk;
    const flows = groups.length > 1 ? ` (${groups.length} columns, each in order)` : "";
    lines.push(`  ${ok ? "✓" : "✗"} ${rel(file)}${isPdf ? ` · ${pages} page${pages === 1 ? "" : "s"}` : ""} · ${blocks.length - missing.length - outOfOrder.length}/${blocks.length} blocks in order${flows}`);
    for (const b of missing) errors.push(`${label}: missing "${b.slice(0, 70)}"`);
    for (const b of outOfOrder) errors.push(`${label}: out of order "${b.slice(0, 70)}"`);
    return text;
  };

  // Only listed and unlisted variants may have public pages; dev-only routes never.
  const sharing = new Map();
  const variantsDir = join(dataDir, "variants");
  for (const f of existsSync(variantsDir) ? readdirSync(variantsDir).filter((f) => f.endsWith(".json")) : []) {
    try {
      const v = JSON.parse(readFileSync(join(variantsDir, f), "utf8"));
      sharing.set(v.id, v.sharing);
    } catch {}
  }
  const publicDirs = [];
  for (const id of variantDirs(dist)) {
    if (["preview", "preview-send", "editor"].includes(id)) errors.push(`PRIVATE dev-only ${id} pages found in public build dist/${id}/`);
    else if (sharing.get(id) === "files-only") errors.push(`PRIVATE files-only variant "${id}" has a public page in dist/${id}/`);
    else if (!existsSync(join(dist, id, "index.html"))) errors.push(`dist/${id}/ has no index.html`);
    else publicDirs.push(id);
  }

  lines.push("Public build (dist/):");
  // Each file is compared with the page it came from (D-069): the designed PDF
  // with /<variant>/, the ATS PDF and the .docx with /<variant>/ats/.
  const pageFor = (file) => (/-ats\.pdf$|\.docx$/.test(file) ? "ats/index.html" : "index.html");
  for (const id of publicDirs) {
    const dir = join(dist, id);
    const files = readdirSync(dir).filter((f) => /\.(pdf|docx)$/.test(f));
    for (const f of files) {
      const page = join(dir, pageFor(f));
      if (!existsSync(page)) {
        errors.push(`${rel(join(dir, f))}: no page ${rel(page)} to compare against`);
        continue;
      }
      await checkFile(join(dir, f), expectedBlockGroups(readFileSync(page, "utf8")), rel(join(dir, f)));
    }
    if (!files.some((f) => /-ats\.pdf$/.test(f))) errors.push(`${id}: no ATS PDF in dist/`);
    if (!files.some((f) => /\.pdf$/.test(f) && !/-ats\.pdf$/.test(f))) errors.push(`${id}: no designed PDF in dist/`);
    if (!files.some((f) => f.endsWith(".docx"))) errors.push(`${id}: no .docx in dist/`);
  }
  let scanned = 0;
  for (const file of walk(dist)) {
    const ext = extname(file);
    let text;
    if (ext === ".pdf") text = (await pdfText(file)).text;
    else if (ext === ".docx") text = await docxText(file);
    else if ([".html", ".css", ".js", ".json", ".txt", ".xml", ".svg"].includes(ext)) text = readFileSync(file, "utf8");
    else continue;
    scanned++;
    for (const { field } of containsPrivate(text)) errors.push(`PRIVATE "${field}" found in public file ${rel(file)}`);
  }
  lines.push(`  ${errors.some((e) => e.startsWith("PRIVATE")) ? "✗" : "✓"} privacy: ${privateValues.length} private field(s) absent from ${scanned} public files`);

  if (!skipSend) {
    lines.push("\nSend files (send/):");
    for (const id of variantDirs(sendOut)) {
      for (const f of readdirSync(join(sendOut, id)).filter((f) => /\.(pdf|docx)$/.test(f))) {
        const file = join(sendOut, id, f);
        const htmlPath = join(sendBuild, id, pageFor(f));
        if (!existsSync(htmlPath)) {
          errors.push(`${rel(file)}: no send build page to compare against`);
          continue;
        }
        const text = await checkFile(file, expectedBlockGroups(readFileSync(htmlPath, "utf8")), rel(file));
        const found = containsPrivate(text).map((p) => p.field);
        for (const { field } of privateValues) if (!found.includes(field)) errors.push(`${rel(file)}: private "${field}" missing from send file`);
      }
    }
  }

  return { ok: errors.length === 0, lines, errors };
}

/** The CLI report, same wording as before the refactor. */
export function formatChecks({ lines, errors }) {
  const out = [lines.join("\n")];
  if (errors.length) out.push(`\nProblems:\n${errors.map((e) => `  ✗ ${e}`).join("\n")}`);
  else out.push("\nAll output checks passed.");
  return out.join("\n");
}
