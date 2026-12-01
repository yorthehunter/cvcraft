// Pure helpers over the library and variants: generated ids, who uses what,
// and removing references when something is deleted.
import type { Library, Variant } from "../lib/resume";
import type { Variants } from "./api";
import { SECTION_TYPES } from "../../core/sections.mjs";

// ---------- ids ----------

/** "Introduced and operationalized Tive's design system…" → "introduced-operationalized-tives" */
export function slug(text: string, maxWords = 3): string {
  const stop = new Set(["a", "an", "and", "the", "of", "for", "to", "in", "on", "with", "at", "by"]);
  const words = text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/[\s-]+/)
    .filter((w) => w && !stop.has(w));
  return words.slice(0, maxWords).join("-") || "item";
}

/** Every id in the library. */
export function allIds(lib: Library): Set<string> {
  const ids = new Set<string>();
  for (const p of lib.basics.profiles ?? []) ids.add(p.id);
  for (const s of lib.summaries ?? []) ids.add(s.id);
  for (const w of lib.work) {
    ids.add(w.id);
    for (const p of w.positions) {
      ids.add(p.id);
      for (const h of p.highlights ?? []) ids.add(h.id);
    }
  }
  for (const list of [lib.education, lib.skills, lib.tools, lib.development]) for (const i of list ?? []) ids.add(i.id);
  return ids;
}

/**
 * A new id from a prefix and some text, unique in the library. Ids are made
 * once, when an item is added, and never change afterwards: variants refer to them.
 */
export function newId(lib: Library, prefix: string, text: string): string {
  const ids = allIds(lib);
  const base = `${prefix}.${slug(text)}`;
  if (!ids.has(base)) return base;
  for (let n = 2; ; n++) if (!ids.has(`${base}-${n}`)) return `${base}-${n}`;
}

/** "work.stitch-fix" → "stitch-fix"; used as the middle part of child ids. */
export const shortOf = (id: string) => id.split(".").slice(1).join(".") || id;

// ---------- usage ----------

type Section = Variant["sections"][number];

/** For each library id, the titles of the variants that include it (listed or by default). */
export function usage(lib: Library, variants: Variants): Map<string, string[]> {
  const used = new Map<string, string[]>();
  const add = (id: string, title: string) => {
    const list = used.get(id) ?? [];
    if (!list.includes(title)) list.push(title);
    used.set(id, list);
  };
  for (const v of Object.values(variants)) {
    for (const s of v.sections as Section[]) {
      if (s.type === "summary" || s.type === "custom") add(s.ref, v.title);
      else if (s.type === "experience") {
        const workPicks = s.items ?? lib.work.map((w) => ({ ref: w.id }));
        for (const wp of workPicks) {
          const w = lib.work.find((x) => x.id === wp.ref);
          if (!w) continue;
          add(w.id, v.title);
          const posPicks = (wp as any).positions ?? w.positions.map((p) => ({ ref: p.id }));
          for (const pp of posPicks) {
            const p = w.positions.find((x) => x.id === pp.ref);
            if (!p) continue;
            add(p.id, v.title);
            const hlPicks = pp.highlights ?? (p.highlights ?? []).map((h) => ({ ref: h.id }));
            for (const hp of hlPicks) add(hp.ref, v.title);
          }
        }
      } else {
        const list = (lib as any)[(SECTION_TYPES as any)[s.type].store] ?? [];
        for (const p of s.items ?? list.map((i: { id: string }) => ({ ref: i.id }))) add(p.ref, v.title);
      }
    }
  }
  return used;
}

/** Variants that name `ids` explicitly (default "include everything" lists don't count). */
export function explicitRefs(variants: Variants, ids: string[]): string[] {
  const want = new Set(ids);
  return Object.values(variants)
    .filter((v) => JSON.stringify(v.sections).match(/"ref":"([^"]+)"/g)?.some((m) => want.has(m.slice(7, -1))))
    .map((v) => v.id);
}

/**
 * A copy of the variant with every reference to `ids` removed. A summary
 * section whose summary is deleted is removed entirely.
 */
export function removeRefs(v: Variant, ids: string[]): Variant {
  const drop = new Set(ids);
  const keep = <T extends { ref: string }>(list: T[] | undefined) => list?.filter((p) => !drop.has(p.ref));
  const sections = (v.sections as Section[])
    .filter((s) => !((s.type === "summary" || s.type === "custom") && drop.has(s.ref)))
    .map((s) => {
      if (s.type === "summary" || s.type === "custom") return s;
      if (s.type === "experience") {
        if (!s.items) return s;
        return {
          ...s,
          items: keep(s.items)!.map((wp) =>
            wp.positions
              ? { ...wp, positions: keep(wp.positions)!.map((pp) => (pp.highlights ? { ...pp, highlights: keep(pp.highlights) } : pp)) }
              : wp,
          ),
        };
      }
      return s.items ? { ...s, items: keep(s.items) } : s;
    });
  return { ...v, sections } as Variant;
}

/** Every id inside an item (the item and its children), for deletes. */
export function idsWithin(item: any): string[] {
  const out: string[] = [];
  const walk = (x: any) => {
    if (!x || typeof x !== "object") return;
    if (Array.isArray(x)) return x.forEach(walk);
    if (typeof x.id === "string") out.push(x.id);
    Object.values(x).forEach(walk);
  };
  walk(item);
  return out;
}

// ---------- issues ----------

/** "/work/2/positions/0/highlights/3/text" → which form to open. */
export function selectionForPath(path: string): Selection {
  const [, top, i] = path.split("/");
  if (top === "work" && i !== undefined) return { kind: "work", index: Number(i) };
  if (top === "basics") return { kind: "profile" };
  if (["summaries", "education", "skills", "tools", "development"].includes(top)) return { kind: top as Selection["kind"] } as Selection;
  return { kind: "profile" };
}

export type Selection =
  | { kind: "sections" }
  | { kind: "style" }
  | { kind: "profile" }
  | { kind: "summaries" }
  | { kind: "work"; index: number }
  | { kind: "education" }
  | { kind: "skills" }
  | { kind: "tools" }
  | { kind: "development" };
