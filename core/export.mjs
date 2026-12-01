// The export as a function (M2a): validate → public build + PDFs (dist/) →
// send build + PDFs/.docx (send/) → output checks. Used by `pnpm export`,
// publish-site and the editor's dev API. Everything is async, so the dev
// server stays responsive while it runs.
//
//   public build → dist/            web pages + downloadable PDF/.docx, no private fields (deployable)
//   send build   → send/<variant>/  PDF/.docx with private fields, for sending directly (never published)

import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { loadData } from "./storage.mjs";
import { validateData, formatValidation } from "./validate.mjs";
import { printPdf } from "./pdf.mjs";
import { checkOutputs, formatChecks } from "./checks.mjs";

const BASE = "/cvcraft";
const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".woff2": "font/woff2", ".woff": "font/woff", ".json": "application/json", ".svg": "image/svg+xml" };

/** Serves a build folder at /cvcraft/ on a random local port, for printing. */
export function serveStatic(dir) {
  return new Promise((ok) => {
    const server = createServer((req, res) => {
      const url = decodeURIComponent(new URL(req.url, "http://x").pathname);
      if (!url.startsWith(BASE)) return res.writeHead(404).end();
      let file = join(dir, url.slice(BASE.length));
      if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
      if (!file.startsWith(dir) || !existsSync(file)) return res.writeHead(404).end();
      res.writeHead(200, { "Content-Type": TYPES[extname(file)] ?? "application/octet-stream" }).end(readFileSync(file));
    });
    server.listen(0, "127.0.0.1", () => ok({ server, origin: `http://127.0.0.1:${server.address().port}` }));
  });
}

/** Each built variant folder and its file names (taken from the .docx the build wrote). */
function builtVariants(dir) {
  return readdirSync(dir)
    .filter((d) => !d.startsWith("_") && statSync(join(dir, d)).isDirectory())
    .map((id) => {
      const docx = readdirSync(join(dir, id)).find((f) => f.endsWith(".docx"));
      return docx && { id, docx, pdf: docx.replace(/\.docx$/, ".pdf"), atsPdf: docx.replace(/\.docx$/, "-ats.pdf") };
    })
    .filter(Boolean);
}

function runAstroBuild({ root, env, args, log }) {
  return new Promise((ok, fail) => {
    // NODE_ENV must be production: run from inside `astro dev` (the editor's
    // API), the child would inherit "development" and build dev-only pages and
    // files-only variants into the public build (found in M2a testing).
    const child = spawn(join(root, "node_modules", ".bin", "astro"), ["build", "--silent", ...args], {
      cwd: root,
      env: { ...env, NODE_ENV: "production" },
      stdio: ["ignore", "pipe", "pipe"],
    });
    const forward = (chunk) => String(chunk).split("\n").filter((l) => l.trim()).forEach((l) => log(l));
    child.stdout.on("data", forward);
    child.stderr.on("data", forward);
    child.on("exit", (code) => (code === 0 ? ok() : fail(new Error(`astro build ${args.join(" ")} failed`))));
  });
}

let running = false;
export const exportRunning = () => running;

/**
 * @param {{ root: string, dataDir: string, skipSend?: boolean, log?: (line: string) => void }} opts
 * @returns {Promise<{ ok: boolean, stage: string, validation?: any, check?: { ok: boolean, lines: string[], errors: string[] }, error?: string }>}
 */
export async function runExport({ root, dataDir, skipSend = false, log = () => {} }) {
  if (running) return { ok: false, stage: "busy", error: "An export is already running." };
  running = true;
  const step = (msg) => log(`\n▸ ${msg}`);
  const env = { ...process.env, CVCRAFT_DATA: dataDir };
  const sendBuild = join(root, ".send-build");
  try {
    step("Validate data");
    const validation = validateData(loadData(dataDir), { schemasDir: join(root, "schemas") });
    log(formatValidation(validation, dataDir));
    if (validation.errors.length) return { ok: false, stage: "validate", validation };

    // Two PDFs per variant (D-069): designed (from /<variant>/) and ATS (from /<variant>/ats/).
    const printAll = async (dir, outDirFor) => {
      const { server, origin } = await serveStatic(dir);
      try {
        for (const v of builtVariants(dir)) {
          const outDir = outDirFor(v);
          mkdirSync(outDir, { recursive: true });
          for (const [path, file] of [[`${v.id}/`, v.pdf], [`${v.id}/ats/`, v.atsPdf]]) {
            await printPdf(`${origin}${BASE}/${path}`, join(outDir, file));
            log(`  ✓ ${path.padEnd(28)} → ${join(outDir, file).replace(root + "/", "")}`);
          }
        }
      } finally {
        server.close();
      }
    };

    step("Public build → dist/");
    await runAstroBuild({ root, env: { ...env, CVCRAFT_BUILD: "public" }, args: [], log });
    step("Print public PDFs");
    const dist = join(root, "dist");
    await printAll(dist, (v) => join(dist, v.id));

    if (!skipSend) {
      const sendOut = join(root, "send");
      rmSync(sendBuild, { recursive: true, force: true });
      rmSync(sendOut, { recursive: true, force: true });
      step("Send build (private fields included; never published)");
      await runAstroBuild({ root, env: { ...env, CVCRAFT_BUILD: "send" }, args: ["--outDir", sendBuild], log });
      step("Print send PDFs → send/");
      await printAll(sendBuild, (v) => join(sendOut, v.id));
      for (const v of builtVariants(sendBuild)) cpSync(join(sendBuild, v.id, v.docx), join(sendOut, v.id, v.docx));
    }

    // The send build's pages stay until the check has compared against them, then go.
    step("Check outputs");
    const check = await checkOutputs({ root, dataDir, skipSend });
    log(formatChecks(check));
    return { ok: check.ok, stage: "check", validation, check };
  } catch (e) {
    log(`\n✗ ${e.message}`);
    return { ok: false, stage: "error", error: e.message };
  } finally {
    rmSync(sendBuild, { recursive: true, force: true });
    running = false;
  }
}
