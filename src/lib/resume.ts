// Loads the library and variants and resolves a variant into a render model:
// every ref replaced by its library item, rewordings applied, headings chosen
// for the output profile, private fields only for the "send" audience.
// Templates only ever see the render model.
//
// Profiles (D-069):
//   designed      web, mobile, print as shown, designed PDF: the theme's layout and display labels
//   print-simple  the theme's look in one column with normalized sizes
//   ats           fixed layout for applicant tracking systems (D-054): ATS headings,
//                 title-first roles, no company descriptions, full link addresses
// Audience: "public" (web page and its downloads) or "send" (files you send: adds private fields).
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { dataDir, buildKind } from "./paths.mjs";
import { SECTION_TYPES, headingFor } from "../../core/sections.mjs";
import { THEMES, DEFAULT_THEME } from "../../core/themes.mjs";

// ---------- library and variant shapes (mirror schemas/*.json) ----------
type Highlight = { id: string; text: string; tags?: string[] };
type Position = { id: string; position: string; startDate: string; endDate?: string; summary?: string; highlights?: Highlight[] };
type Work = { id: string; name: string; description?: string; url?: string; startDate: string; endDate?: string; positions: Position[] };
type Keyworded = { id: string; name?: string; keywords: string[] };
type Education = { id: string; institution: string; studyType: string; area: string; startDate?: string; endDate?: string };
type Course = { id: string; name: string; issuer: string; instructor?: string; date?: string; url?: string };
type Certification = { id: string; name: string; issuer: string; date?: string; credentialId?: string; url?: string };
type Award = { id: string; title: string; issuer?: string; date?: string; summary?: string };
type Project = { id: string; name: string; role?: string; startDate?: string; endDate?: string; url?: string; summary?: string; highlights?: Highlight[] };
type CustomEntry = { id: string; title: string; subtitle?: string; startDate?: string; endDate?: string; highlights?: Highlight[] };
type CustomSection = { id: string; entries: CustomEntry[] };
type Summary = { id: string; paragraphs: string[] };
type Profile = { id: string; network: string; label?: string; url: string };
export type Library = {
  basics: { name: string; label: string; email: string; location?: { city: string; region: string }; profiles?: Profile[] };
  summaries?: Summary[];
  work: Work[];
  education?: Education[];
  skills?: Keyworded[];
  tools?: Keyworded[];
  development?: Course[];
  certifications?: Certification[];
  awards?: Award[];
  projects?: Project[];
  customSections?: CustomSection[];
};

type Pick = { ref: string };
type HighlightPick = Pick & { text?: string; overrideOf?: string };
type PositionPick = Pick & { highlights?: HighlightPick[] };
type WorkPick = Pick & { positions?: PositionPick[] };
type Note = { text: string; url?: string };
type ListType = "skills" | "tools" | "education" | "development" | "certifications" | "awards" | "projects";
export type VariantSection =
  | { type: "summary"; heading: string; ref: string; note?: Note }
  | { type: "custom"; heading: string; ref: string; note?: Note }
  | { type: "experience"; heading: string; items?: WorkPick[]; note?: Note }
  | { type: ListType; heading: string; items?: Pick[]; note?: Note };
export type VariantStyle = { fontPair?: string; size?: string; density?: string; accent?: string };
export type Variant = {
  id: string;
  title: string;
  sharing: "listed" | "unlisted" | "files-only";
  page: { size: "letter"; maxPages?: number };
  label?: string;
  theme?: keyof typeof THEMES;
  style?: VariantStyle;
  sections: VariantSection[];
};

// ---------- render model ----------
export type Profile_ = "designed" | "print-simple" | "ats";
export type Audience = "public" | "send";
/** `label` is printed in ATS outputs, where each detail gets its own line ("Email: …"). */
export type Contact = { kind: "location" | "email" | "phone" | "link"; text: string; href?: string; label?: string };
export type RenderedPosition = { id: string; title: string; startDate: string; endDate?: string; summary?: string; highlights: { id: string; text: string }[] };
export type RenderedWork = { id: string; name: string; description?: string; startDate: string; endDate?: string; positions: RenderedPosition[] };
type Base = { heading: string; label: string; atsHeading: string; region: "main" | "side"; note?: Note };
export type RenderedSection = Base &
  (
    | { type: "summary"; paragraphs: string[] }
    | { type: "experience"; items: RenderedWork[] }
    | { type: "skills" | "tools"; items: Keyworded[] }
    | { type: "education"; items: Education[] }
    | { type: "development"; items: Course[] }
    | { type: "certifications"; items: Certification[] }
    | { type: "awards"; items: Award[] }
    | { type: "projects"; items: Project[] }
    | { type: "custom"; items: CustomEntry[] }
  );
export type Resume = {
  variant: Pick & { title: string; sharing: Variant["sharing"]; page: Variant["page"] };
  profile: Profile_;
  audience: Audience;
  /** "single" | "columns" (designed themes) or "ats". print-simple is always "single". */
  layout: "single" | "columns" | "ats";
  theme: string;
  style: VariantStyle;
  name: string;
  label: string;
  contact: Contact[];
  sections: RenderedSection[];
  files: { pdf: string; atsPdf: string; docx: string };
  jsonLd: Record<string, unknown>;
};

const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;

export function loadLibrary(): Library {
  return readJson<Library>(join(dataDir, "library.json"));
}

export function loadVariants(): Variant[] {
  const dir = join(dataDir, "variants");
  return readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((f) => readJson<Variant>(join(dir, f)));
}

/**
 * Variants rendered in this build. The public build skips files-only variants.
 * Dev shows everything for preview, and the send build renders everything
 * because files-only variants still need their files (D-025).
 */
export function publishedVariants(dev: boolean): Variant[] {
  return loadVariants().filter((v) => dev || buildKind === "send" || v.sharing !== "files-only");
}

const slug = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const shortUrl = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

function byId<T extends { id: string }>(list: T[] | undefined, id: string, what: string): T {
  const found = list?.find((i) => i.id === id);
  if (!found) throw new Error(`Unknown ${what} "${id}". Run pnpm validate.`);
  return found;
}

function readPrivate(audience: Audience): { phone?: string } {
  const path = join(dataDir, "contact.private.json");
  return audience === "send" && existsSync(path) ? readJson(path) : {};
}

export type ResolveOptions = { profile?: Profile_; audience?: Audience };

/** `audience` defaults to the process's build (CVCRAFT_BUILD); `profile` to designed. */
export function resolveVariant(lib: Library, v: Variant, { profile = "designed", audience = buildKind }: ResolveOptions = {}): Resume {
  const b = lib.basics;
  const priv = readPrivate(audience);
  const ats = profile === "ats";
  const theme = v.theme ?? DEFAULT_THEME;
  const layout: Resume["layout"] = ats ? "ats" : profile === "print-simple" ? "single" : (THEMES[theme].layout as Resume["layout"]);

  // Contact: profiles show their address as text so it survives parsers that
  // drop link targets (D-035): short in designed outputs, full in ATS, since
  // Workday ignored the short form (D-054).
  const linkText = (url: string) => (ats ? url.replace(/\/$/, "") : shortUrl(url));
  const contact: Contact[] = [];
  if (b.location) contact.push({ kind: "location", text: `${b.location.city}, ${b.location.region}` });
  if (priv.phone) contact.push({ kind: "phone", label: "Phone", text: priv.phone, href: `tel:${priv.phone.replace(/[^0-9+]/g, "")}` });
  contact.push({ kind: "email", label: "Email", text: b.email, href: `mailto:${b.email}` });
  for (const p of b.profiles ?? []) contact.push({ kind: "link", label: p.network, text: p.label ?? linkText(p.url), href: p.url });

  const pickAll = <T extends { id: string }>(items: Pick[] | undefined, list: T[] | undefined, what: string) =>
    (items ?? (list ?? []).map((i) => ({ ref: i.id }))).map((p) => byId(list, p.ref, what));

  const sections = v.sections.map((s): RenderedSection => {
    const def = SECTION_TYPES[s.type];
    const base: Base = { heading: headingFor(s, profile), label: s.heading, atsHeading: def.atsHeading, region: def.region, note: s.note };
    switch (s.type) {
      case "summary":
        return { type: "summary", ...base, paragraphs: byId(lib.summaries, s.ref, "summary").paragraphs };
      case "custom":
        return { type: "custom", ...base, items: byId(lib.customSections, s.ref, "custom section").entries };
      case "experience": {
        const workPicks = s.items ?? lib.work.map((w) => ({ ref: w.id }));
        const items = workPicks.map((wp): RenderedWork => {
          const w = byId(lib.work, wp.ref, "employer");
          const posPicks = wp.positions ?? w.positions.map((p) => ({ ref: p.id }));
          return {
            id: w.id,
            name: w.name,
            // ATS outputs leave company descriptions out: between the company and
            // the job title, Workday read them as the end of the entry (D-051).
            description: ats ? undefined : w.description,
            startDate: w.startDate,
            endDate: w.endDate,
            positions: posPicks.map((pp: PositionPick): RenderedPosition => {
              const p = byId(w.positions, pp.ref, "position");
              const hlPicks = pp.highlights ?? (p.highlights ?? []).map((h) => ({ ref: h.id }));
              return {
                id: p.id,
                title: p.position,
                startDate: p.startDate,
                endDate: p.endDate,
                summary: p.summary,
                highlights: hlPicks.map((hp: HighlightPick) => {
                  const h = byId(p.highlights, hp.ref, "bullet");
                  return { id: h.id, text: hp.text ?? h.text };
                }),
              };
            }),
          };
        });
        return { type: "experience", ...base, items };
      }
      case "skills":
      case "tools":
        return { type: s.type, ...base, items: pickAll(s.items, lib[s.type], s.type) };
      case "education":
        return { type: "education", ...base, items: pickAll(s.items, lib.education, "education") };
      case "development":
        return { type: "development", ...base, items: pickAll(s.items, lib.development, "course") };
      case "certifications":
        return { type: "certifications", ...base, items: pickAll(s.items, lib.certifications, "certification") };
      case "awards":
        return { type: "awards", ...base, items: pickAll(s.items, lib.awards, "award") };
      case "projects":
        return { type: "projects", ...base, items: pickAll(s.items, lib.projects, "project") };
    }
  });

  const fileBase = `${slug(b.name)}-resume-${v.id}`;
  const current = lib.work.find((w) => !w.endDate);
  const jsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: b.name,
    jobTitle: current?.positions.find((p) => !p.endDate)?.position,
    email: `mailto:${b.email}`,
    ...(b.location && { address: { "@type": "PostalAddress", addressLocality: b.location.city, addressRegion: b.location.region } }),
    ...(current && { worksFor: { "@type": "Organization", name: current.name } }),
    sameAs: (b.profiles ?? []).map((p) => p.url),
  };
  if (priv.phone) jsonLd.telephone = priv.phone;

  return {
    variant: { ref: v.id, title: v.title, sharing: v.sharing, page: v.page },
    profile,
    audience,
    layout,
    theme: ats ? "ats" : theme,
    // print-simple normalizes sizes and spacing: only font pair and accent carry over.
    style: ats ? {} : profile === "print-simple" ? { fontPair: v.style?.fontPair, accent: v.style?.accent } : (v.style ?? {}),
    name: b.name,
    label: v.label ?? b.label,
    contact,
    sections,
    files: { pdf: `${fileBase}.pdf`, atsPdf: `${fileBase}-ats.pdf`, docx: `${fileBase}.docx` },
    jsonLd,
  };
}
