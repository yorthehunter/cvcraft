// Validation as a function (M2a). Used by `pnpm validate`, the export, and the
// editor's dev API. Takes loaded data (see storage.mjs) and returns structured
// issues, each with the file and the JSON Pointer path it belongs to, so the
// editor can show a problem next to its field.
//
// Checks: schema (library, variants, private contact), then what a schema
// can't express: ids unique, dates in order, every ref resolves to the right
// kind of item, bullets belong to the role they're listed under, no duplicate
// picks, stale rewordings, unused bullets.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { SECTION_TYPES, REQUIRED_SECTIONS } from "./sections.mjs";

/** @typedef {{ file: string, path: string, message: string }} Issue */
/** @typedef {{ id: string, sharing: string, sections: number, roles: number, bullets: number, words: number, ok: boolean }} VariantSummary */
/** @typedef {{ errors: Issue[], warnings: Issue[], info: Issue[], summaries: VariantSummary[] }} ValidationResult */

const validators = new Map();

/** Compiled schema validators, cached per schemas folder. */
function schemaValidators(schemasDir) {
  if (validators.has(schemasDir)) return validators.get(schemasDir);
  const ajv = new Ajv2020({ allErrors: true, strict: true, allowUnionTypes: true });
  addFormats(ajv);
  for (const name of ["library", "variant", "contact-private"]) {
    ajv.addSchema(JSON.parse(readFileSync(join(schemasDir, `${name}.schema.json`), "utf8")));
  }
  const get = (name) => ajv.getSchema(`https://cvcraft.local/schemas/${name}.schema.json`);
  const v = { library: get("library"), variant: get("variant"), "contact-private": get("contact-private") };
  validators.set(schemasDir, v);
  return v;
}

// Library item kind for each list-style section type.
const SECTION_KIND = { skills: "skill", tools: "tools", education: "education", development: "development", certifications: "certification", awards: "award", projects: "project" };
const PALETTE = { raspberry: "#c4005c", teal: "#00756a", indigo: "#3b3fb6", ink: "#1d2229" };

/** WCAG contrast ratio of a hex color against white. */
function contrastOnWhite(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return 1.05 / (l + 0.05);
}
const countWords = (s) => s.split(/\s+/).filter(Boolean).length;

/**
 * @param {import("./storage.mjs").CvData} data
 * @param {{ schemasDir: string }} opts
 * @returns {ValidationResult}
 */
export function validateData(data, { schemasDir }) {
  const errors = [];
  const warnings = [];
  const info = [];
  const err = (file, path, message) => errors.push({ file, path, message });
  const warn = (file, path, message) => warnings.push({ file, path, message });
  const schemas = schemaValidators(schemasDir);

  for (const e of data.readErrors ?? []) err(e.file, "", e.message);

  const checkSchema = (name, value, file) => {
    const validate = schemas[name];
    if (validate(value)) return true;
    for (const e of validate.errors) err(file, e.instancePath, `${e.instancePath || "(root)"} ${e.message}`);
    return false;
  };

  // ---------- library ----------
  const library = data.library;
  const libraryOk = !!library && checkSchema("library", library, "library.json");

  /** id → { kind, value, parent, path } */
  const items = new Map();
  const index = (id, kind, value, path, parent) => {
    if (items.has(id)) err("library.json", path, `duplicate id "${id}"`);
    items.set(id, { kind, value, parent, path });
  };
  if (libraryOk) {
    (library.basics.profiles ?? []).forEach((p, i) => index(p.id, "profile", p, `/basics/profiles/${i}`));
    (library.summaries ?? []).forEach((s, i) => index(s.id, "summary", s, `/summaries/${i}`));
    (library.work ?? []).forEach((w, wi) => {
      index(w.id, "work", w, `/work/${wi}`);
      w.positions.forEach((pos, pi) => {
        index(pos.id, "position", pos, `/work/${wi}/positions/${pi}`, w.id);
        (pos.highlights ?? []).forEach((h, hi) => index(h.id, "highlight", h, `/work/${wi}/positions/${pi}/highlights/${hi}`, pos.id));
      });
    });
    (library.education ?? []).forEach((e, i) => index(e.id, "education", e, `/education/${i}`));
    (library.skills ?? []).forEach((s, i) => index(s.id, "skill", s, `/skills/${i}`));
    (library.tools ?? []).forEach((t, i) => index(t.id, "tools", t, `/tools/${i}`));
    (library.development ?? []).forEach((d, i) => index(d.id, "development", d, `/development/${i}`));
    (library.certifications ?? []).forEach((c, i) => index(c.id, "certification", c, `/certifications/${i}`));
    (library.awards ?? []).forEach((a, i) => index(a.id, "award", a, `/awards/${i}`));
    (library.projects ?? []).forEach((p, i) => {
      index(p.id, "project", p, `/projects/${i}`);
      (p.highlights ?? []).forEach((h, hi) => index(h.id, "project-highlight", h, `/projects/${i}/highlights/${hi}`, p.id));
    });
    (library.customSections ?? []).forEach((c, i) => {
      index(c.id, "customSection", c, `/customSections/${i}`);
      c.entries.forEach((e, ei) => {
        index(e.id, "custom-entry", e, `/customSections/${i}/entries/${ei}`, c.id);
        (e.highlights ?? []).forEach((h, hi) => index(h.id, "custom-highlight", h, `/customSections/${i}/entries/${ei}/highlights/${hi}`, e.id));
      });
    });

    (library.work ?? []).forEach((w, wi) => {
      w.positions.forEach((pos, pi) => {
        if (pos.endDate && pos.endDate < pos.startDate) err("library.json", `/work/${wi}/positions/${pi}/endDate`, `${pos.id} ends before it starts`);
      });
      if (w.endDate && w.endDate < w.startDate) err("library.json", `/work/${wi}/endDate`, `${w.id} ends before it starts`);
    });
  }

  // ---------- private contact ----------
  if (data.contactPrivate === undefined) {
    info.push({ file: "contact.private.json", path: "", message: "No contact.private.json: the send build will have no phone number." });
  } else if (data.contactPrivate !== null) {
    checkSchema("contact-private", data.contactPrivate, "contact.private.json");
  }

  // ---------- variants ----------
  const variants = data.variants ?? [];
  if (variants.length === 0) warn("variants/", "", "no variants found");
  const usedHighlights = new Set();
  const variantIds = new Set();
  const summaries = [];

  const expectRef = (file, path, ref, kind, where) => {
    const item = items.get(ref);
    if (!item) return err(file, path, `${where}: "${ref}" isn't in the library`), null;
    if (item.kind !== kind) return err(file, path, `${where}: "${ref}" is a ${item.kind}, expected a ${kind}`), null;
    return item;
  };
  const noDupes = (file, path, refs, where) => {
    const seen = new Set();
    for (const r of refs) {
      if (seen.has(r)) err(file, path, `${where}: "${r}" is picked twice`);
      seen.add(r);
    }
  };

  for (const { file, fileId, value: v } of variants) {
    if (!v || !checkSchema("variant", v, file) || !libraryOk) continue;
    const errorsBefore = errors.length;

    if (v.id !== fileId) err(file, "/id", `id "${v.id}" should match the file name`);
    if (variantIds.has(v.id)) err(file, "/id", `duplicate variant id "${v.id}"`);
    variantIds.add(v.id);
    noDupes(file, "/sections", v.sections.filter((s) => s.type !== "custom").map((s) => s.type), "sections");
    for (const t of REQUIRED_SECTIONS) {
      if (!v.sections.some((s) => s.type === t)) warn(file, "/sections", `no ${SECTION_TYPES[t].atsHeading} section: applicant tracking systems expect one`);
    }
    if (v.style?.accent) {
      const hex = PALETTE[v.style.accent] ?? v.style.accent;
      const ratio = contrastOnWhite(hex);
      if (ratio < 4.5) err(file, "/style/accent", `accent ${v.style.accent} has ${ratio.toFixed(1)}:1 contrast on white; text needs at least 4.5:1`);
    }

    let roles = 0;
    let bullets = 0;
    let words = 0;

    v.sections.forEach((section, si) => {
      const where = `section "${section.heading}"`;
      const sPath = `/sections/${si}`;
      if (section.type === "summary") {
        const item = expectRef(file, `${sPath}/ref`, section.ref, "summary", where);
        if (item) words += item.value.paragraphs.reduce((n, p) => n + countWords(p), 0);
        return;
      }
      if (section.type === "custom") {
        const item = expectRef(file, `${sPath}/ref`, section.ref, "customSection", where);
        if (item) for (const e of item.value.entries) words += countWords(e.title) + (e.highlights ?? []).reduce((n, h) => n + countWords(h.text), 0);
        return;
      }
      if (section.type === "experience") {
        const listed = !!section.items;
        const workPicks = section.items ?? library.work.map((w) => ({ ref: w.id }));
        noDupes(file, `${sPath}/items`, workPicks.map((p) => p.ref), where);
        workPicks.forEach((wp, wi) => {
          const wPath = listed ? `${sPath}/items/${wi}` : sPath;
          const work = expectRef(file, `${wPath}${listed ? "/ref" : ""}`, wp.ref, "work", where);
          if (!work) return;
          const posListed = listed && !!wp.positions;
          const posPicks = wp.positions ?? work.value.positions.map((p) => ({ ref: p.id }));
          noDupes(file, `${wPath}/positions`, posPicks.map((p) => p.ref), `${where} › ${wp.ref}`);
          posPicks.forEach((pp, pi) => {
            const pPath = posListed ? `${wPath}/positions/${pi}` : wPath;
            const pos = expectRef(file, `${pPath}${posListed ? "/ref" : ""}`, pp.ref, "position", `${where} › ${wp.ref}`);
            if (!pos) return;
            if (pos.parent !== wp.ref) err(file, pPath, `${where}: position "${pp.ref}" belongs to "${pos.parent}", not "${wp.ref}"`);
            roles++;
            if (pos.value.summary) words += countWords(pos.value.summary);
            const hlListed = posListed && !!pp.highlights;
            const hlPicks = pp.highlights ?? (pos.value.highlights ?? []).map((h) => ({ ref: h.id }));
            noDupes(file, `${pPath}/highlights`, hlPicks.map((h) => h.ref), `${where} › ${pp.ref}`);
            hlPicks.forEach((hp, hi) => {
              const hPath = hlListed ? `${pPath}/highlights/${hi}` : pPath;
              const hl = expectRef(file, `${hPath}${hlListed ? "/ref" : ""}`, hp.ref, "highlight", `${where} › ${pp.ref}`);
              if (!hl) return;
              if (hl.parent !== pp.ref) err(file, hPath, `${where}: bullet "${hp.ref}" belongs to "${hl.parent}", not "${pp.ref}"`);
              if (hp.text && hp.overrideOf !== hl.value.text) {
                warn(file, `${hPath}/text`, `rewording of "${hp.ref}" may be stale: the library text changed since it was reworded`);
              }
              usedHighlights.add(hp.ref);
              bullets++;
              words += countWords(hp.text ?? hl.value.text);
            });
          });
        });
        return;
      }
      const kind = SECTION_KIND[section.type];
      const listed = !!section.items;
      const picks = section.items ?? (library[SECTION_TYPES[section.type].store] ?? []).map((i) => ({ ref: i.id }));
      noDupes(file, `${sPath}/items`, picks.map((p) => p.ref), where);
      picks.forEach((p, i) => {
        const item = expectRef(file, listed ? `${sPath}/items/${i}/ref` : sPath, p.ref, kind, where);
        if (item?.value.keywords) words += item.value.keywords.reduce((n, k) => n + countWords(k), 0);
      });
    });

    const ok = !errors.slice(errorsBefore).some((e) => e.file === file);
    summaries.push({ id: v.id, sharing: v.sharing, sections: v.sections.length, roles, bullets, words, ok });
  }

  if (libraryOk) {
    for (const [id, item] of items) {
      if (item.kind === "highlight" && !usedHighlights.has(id)) {
        info.push({ file: "library.json", path: item.path, message: `Bullet "${id}" isn't used by any variant.` });
      }
    }
  }

  return { errors, warnings, info, summaries };
}

/** The CLI report, same wording as before the refactor. */
export function formatValidation(result, dataDir) {
  const out = [`CVCraft validate — ${dataDir}\n`];
  for (const s of result.summaries) {
    out.push(`  ${s.ok ? "✓" : "✗"} ${s.id} (${s.sharing}): ${s.sections} sections, ${s.roles} roles, ${s.bullets} bullets, ~${s.words} words`);
  }
  if (result.info.length) out.push(`\nNotes:\n${result.info.map((i) => `  · ${i.message}`).join("\n")}`);
  if (result.warnings.length) out.push(`\nWarnings:\n${result.warnings.map((i) => `  ! ${i.file}: ${i.message}`).join("\n")}`);
  if (result.errors.length) {
    out.push(`\nErrors:\n${result.errors.map((i) => `  ✗ ${i.file}: ${i.message}`).join("\n")}`);
    out.push(`\n${result.errors.length} error(s).`);
  } else {
    out.push(`\nAll checks passed${result.warnings.length ? ` with ${result.warnings.length} warning(s)` : ""}.`);
  }
  return out.join("\n");
}
