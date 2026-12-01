// Dev-server plugin for the editor (M2a). Only active in `astro dev`; nothing
// here exists in the static build.
//
// 1. Data reload: edits to the data folder from outside (a text editor) reload
//    open pages, as before. Writes made through the API instead send a
//    "cvcraft:data-saved" event, so the editor can refresh just its preview.
//
// 2. Download links: PDFs printed on request, .docx routed (see below).
//
// 3. API at /__cvcraft/api/ (JSON):
//    GET  data      library + variants (private contact details are never sent)
//    POST validate  { library?, variants? } → issues, without writing
//    PUT  data      { library?, variants? } → validated, then written; 422 with issues if invalid
//    POST pages     { variant, profile?, audience? } → { pages, starts } by printing
//                   /cvcraft/preview/<audience>/<profile>/<variant>/ (dev-only route, D-040)
//    POST check     full export + output checks → { ok, stage, log, errors }
//
// Requests must come from localhost, carry `X-CVCraft: 1`, and send JSON for
// writes. A page on another site can't set that header without a CORS
// preflight this server never approves, so it can't read or write your data.

import { relative, resolve, join } from "node:path";
import { loadData, mergeData, saveData } from "./storage.mjs";
import { validateData } from "./validate.mjs";

const LOCAL_HOST = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;
const ID = /^[a-z0-9][a-z0-9.-]*$/;

function send(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

function readBody(req, limit = 2_000_000) {
  return new Promise((ok, fail) => {
    let size = 0;
    const chunks = [];
    req.on("data", (c) => {
      size += c.length;
      if (size > limit) {
        fail(Object.assign(new Error("Request too large"), { status: 413 }));
        req.destroy();
      } else chunks.push(c);
    });
    req.on("end", () => {
      try {
        ok(chunks.length ? JSON.parse(Buffer.concat(chunks).toString("utf8")) : {});
      } catch {
        fail(Object.assign(new Error("Body isn't valid JSON"), { status: 400 }));
      }
    });
    req.on("error", fail);
  });
}

/** Rejects anything that isn't the local editor. Returns an error message or null. */
function guard(req) {
  const host = req.headers.host ?? "";
  if (!LOCAL_HOST.test(host)) return "Only available on localhost";
  if (req.headers["x-cvcraft"] !== "1") return "Missing X-CVCraft header";
  const origin = req.headers.origin;
  if (origin && origin !== `http://${host}`) return "Cross-origin requests aren't allowed";
  if (req.method !== "GET" && !(req.headers["content-type"] ?? "").startsWith("application/json")) return "Send JSON";
  return null;
}

/** Only the keys the API accepts, so a request can't write anything else. */
function changesFrom(body) {
  const changes = {};
  if (body.library !== undefined) changes.library = body.library;
  if (body.variants !== undefined) {
    if (!body.variants || typeof body.variants !== "object" || Array.isArray(body.variants)) {
      throw Object.assign(new Error("variants must be an object of { id: variant }"), { status: 400 });
    }
    for (const id of Object.keys(body.variants)) {
      if (!ID.test(id)) throw Object.assign(new Error(`Invalid variant id "${id}"`), { status: 400 });
    }
    changes.variants = body.variants;
  }
  return changes;
}

/**
 * @param {{ root: string, dataDir: string, base?: string }} opts
 * @returns {import("vite").Plugin}
 */
export function cvcraftDev({ root, dataDir, base = "/cvcraft" }) {
  const schemasDir = join(root, "schemas");
  const recentWrites = new Map(); // absolute path → time written by the API

  return {
    name: "cvcraft-dev",
    apply: "serve",
    // Before Astro's own dev middleware, which answers every path under the
    // base (with a 404 for the download links) without passing them on.
    enforce: "pre",
    configureServer(server) {
      server.watcher.add(dataDir);
      server.watcher.on("change", (file) => {
        const abs = resolve(file);
        if (!abs.startsWith(dataDir)) return;
        const at = recentWrites.get(abs);
        if (at && Date.now() - at < 5000) {
          recentWrites.delete(abs);
          server.ws.send({ type: "custom", event: "cvcraft:data-saved", data: { file: relative(dataDir, abs) } });
          return;
        }
        server.ws.send({ type: "full-reload" });
      });

      // Download links in dev (the PDF / ATS PDF / Word buttons). The export
      // writes these files into dist/; the dev server has none, so it makes
      // them on request: PDFs are printed from the page they come from (D-015,
      // public audience: no private fields), and .docx requests get the
      // trailing slash the dev router expects (trailingSlash: "always").
      server.middlewares.use(async (req, res, next) => {
        const path = decodeURIComponent((req.url ?? "").split("?")[0]);
        // Astro may already have taken the base off the path, so it's optional here.
        const m = path.match(new RegExp(`^(?:${base})?/([a-z0-9][a-z0-9.-]*)/([^/]+)\\.(pdf|docx)$`));
        if (!m || !LOCAL_HOST.test(req.headers.host ?? "")) return next();
        const [, variant, name, ext] = m;
        if (ext === "docx") {
          req.url = `${path}/`;
          return next();
        }
        try {
          if (!loadData(dataDir).variants.some((v) => v.fileId === variant)) return next();
          const { printPdf } = await import("./pdf.mjs");
          const { mkdtempSync, readFileSync, rmSync } = await import("node:fs");
          const { tmpdir } = await import("node:os");
          const dir = mkdtempSync(join(tmpdir(), "cvcraft-download-"));
          try {
            const out = join(dir, "resume.pdf");
            await printPdf(`http://${req.headers.host}${base}/${variant}/${name.endsWith("-ats") ? "ats/" : ""}`, out);
            res.statusCode = 200;
            res.setHeader("Content-Type", "application/pdf");
            res.setHeader("Content-Disposition", `attachment; filename="${name}.pdf"`);
            res.setHeader("Cache-Control", "no-store");
            res.end(readFileSync(out));
          } finally {
            rmSync(dir, { recursive: true, force: true });
          }
        } catch (e) {
          send(res, 500, { error: `Couldn't make the PDF: ${e.message}` });
        }
      });

      server.middlewares.use("/__cvcraft/api", async (req, res) => {
        const denied = guard(req);
        if (denied) return send(res, 403, { error: denied });
        const route = `${req.method} ${(req.url ?? "/").split("?")[0].replace(/\/+$/, "")}`;
        try {
          if (route === "GET /data") {
            const data = loadData(dataDir);
            return send(res, 200, {
              library: data.library,
              variants: Object.fromEntries(data.variants.map((v) => [v.fileId, v.value])),
              hasPrivate: data.contactPrivate !== undefined,
              readErrors: data.readErrors,
            });
          }

          if (route === "POST /validate") {
            const merged = mergeData(loadData(dataDir), changesFrom(await readBody(req)));
            return send(res, 200, validateData(merged, { schemasDir }));
          }

          if (route === "PUT /data") {
            const changes = changesFrom(await readBody(req));
            const result = validateData(mergeData(loadData(dataDir), changes), { schemasDir });
            if (result.errors.length) return send(res, 422, { ok: false, ...result });
            const written = saveData(dataDir, changes);
            for (const rel of written) recentWrites.set(join(dataDir, rel), Date.now());
            return send(res, 200, { ok: true, written, ...result });
          }

          if (route === "POST /pages") {
            const body = await readBody(req);
            const { variant } = body;
            // { profile, audience }; the older { build: "send" } means the ATS send file.
            const audience = body.audience === "send" || body.build === "send" ? "send" : "public";
            const profile = ["designed", "print-simple", "ats"].includes(body.profile) ? body.profile : body.build === "send" ? "ats" : "designed";
            if (!ID.test(variant ?? "")) return send(res, 400, { error: "variant must be a variant id" });
            if (!loadData(dataDir).variants.some((v) => v.fileId === variant)) return send(res, 404, { error: `No variant "${variant}"` });
            const { printPageMap } = await import("./pdf.mjs");
            const url = `http://${req.headers.host}${base}/preview/${audience}/${profile}/${variant}/`;
            return send(res, 200, { variant, profile, audience, ...(await printPageMap(url)) });
          }

          if (route === "POST /check") {
            const { runExport, exportRunning } = await import("./export.mjs");
            if (exportRunning()) return send(res, 409, { error: "An export is already running." });
            const log = [];
            const result = await runExport({ root, dataDir, log: (line) => log.push(line) });
            return send(res, 200, { ok: result.ok, stage: result.stage, log, errors: result.check?.errors ?? result.validation?.errors ?? [result.error].filter(Boolean) });
          }

          return send(res, 404, { error: `No route ${route}` });
        } catch (e) {
          return send(res, e.status ?? 500, { error: e.message });
        }
      });
    },
  };
}
