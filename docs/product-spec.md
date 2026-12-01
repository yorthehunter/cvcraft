# CVCraft — Product spec

Written 2026-11-25 from Brian's description of the fuller tool. Status: **direction accepted (D-063–D-067); phase 1 built 2026-11-25 (D-071), awaiting Brian's review; phase 2 next**. Supersedes the remaining M2 steps in [m2-editor-scope.md](m2-editor-scope.md) (M2c–M2f are folded into phase 2 below).

## The product in one line

Write your resume once; get a **designed** version for people (web, mobile, print, PDF) and an **ATS** version for machines, from the same content, without one compromising the other.

That separation already exists in a narrow form: sent files use an ATS layout (D-054) while the web page keeps the design. The pilot proved why it matters: every design choice that pleased a reader (mono labels, letter spacing, drawn bullets, company descriptions, company-first roles) cost something in a parser (see [parse-tests.md](parse-tests.md)). Making the split the core of the product removes the trade-off: the designed version can use two columns, imagery and custom section names, because the ATS export never has to.

## Who it's for (D-064)

Brian, on his own machine, for now. Every flow (landing, import, editor, versions) is designed as a hosted product would design it, so opening it to others later is a deployment and storage change, not a redesign. The storage interface (D-012) and the dev API (D-060) are the seams for that.

Two surfaces, kept distinct:

- **The app**: landing page, import, editor. Local today (`pnpm dev`); hostable later.
- **The published resumes**: static pages on GitHub Pages (D-021). No app code, no JavaScript.

## User journey

### 1. Landing
Logo, a welcome line, and a drop zone for an existing resume (PDF or .docx). Below it, **How it works**: one source → designed versions for people + an ATS version for machines; versions per role; a live site plus PDF and Word.

### 2. Import (D-065)
- Text is extracted locally (pdf.js for PDF, mammoth for .docx, both already in use).
- Claude turns the text into the library's structure (contact, summary, experience → roles → bullets, education, skills, tools, certifications, awards, projects, custom sections), constrained to the schema.
- While it works, the loading screen shows what the tool will let you do next (versions, styles, ATS export), using real fragments of the resume as they arrive.
- **Review before saving**: each section is shown as parsed, with anything uncertain flagged; you accept, fix or drop it. Nothing is saved until you confirm.
- The uploaded file and the confirmed result are kept as the **Original** save point, for before/after later.
- The resume text goes to the Anthropic API only at your explicit start of an import; it's stated on the drop zone.

### 3. Editor
Opens on the **current** resume (the Original right after import).

| Area | What it does |
|---|---|
| **Sections list** (left) | Every section of the resume, in order. Selecting one highlights it in the preview and opens its form. Add, reorder, remove, rename the display label. |
| **Section form** (middle) | Structured per section type (see section model). Custom sections get a simple structure: entries with a title, optional subtitle/dates, bullets. |
| **Preview** (right) | Switch variants (Design Leadership, Design Systems…); switch view: web, mobile, print as shown, print simplified, ATS. Page count and page breaks for print views. |
| **Style** | Apply a theme; adjust fonts, size, color, density within the system (see style system). |
| **Top bar** | Save state ("Saved 4:12 PM"), Save version, Undo/Redo, Download (PDF, .docx: designed or ATS), Export for ATS, Publish. |
| **Variant actions** | Duplicate, rename, delete, change sharing (listed, unlisted, files only). |

## Section model (proposed: D-068)

Every section has a **type** (fixed, machine-readable), a **display label** (yours, with suggestions), and a **structure** (fields that type requires).

| Type | Required? | ATS heading (always) | Display label suggestions | Structure |
|---|---|---|---|---|
| `contact` | must | (no heading; top of page) | — | name, headline, location, email, phone (private), links |
| `experience` | must | Experience | Work Experience, Career, Where I've Worked | employers → roles → bullets (as today) |
| `education` | must | Education | Education & Training | degree, field, school, dates |
| `summary` | often | Summary | Profile, About, Mission | paragraphs |
| `skills` | often | Skills | Areas of Expertise, Skills & Expertise, Core Competencies | named groups of keywords |
| `tools` | often | Technical Skills | Tools, Toolkit | groups of tools |
| `certifications` | often | Certifications | Licenses & Certifications | name, issuer, date, id/url |
| `development` | often | Professional Development | Courses, Learning | name, issuer, instructor, date |
| `awards` | often | Awards | Honors, Recognition | title, issuer, date, note |
| `projects` | often | Projects | Selected Work, Side Projects | name, role, dates, link, bullets |
| `custom` | optional | Additional Information | (your label) | entries: title, subtitle, dates, bullets |

- **Designed outputs** show the display label; **ATS outputs** always show the ATS heading. This makes the earlier wording trade-offs disappear: "Areas of Expertise" or "Mission" can return in the designed version (D-049, D-052 were compromises) while the ATS version says "Skills" and "Summary".
- Section ids in the markup are the type (`section-experience`), so the editor can highlight them and parsers see stable structure.
- Must-haves can't be removed, only hidden from a variant with a warning ("ATS systems expect Education").

## Outputs (proposed: D-069)

Three output profiles, independent of who it's for:

| Profile | Used for | Layout | Rules |
|---|---|---|---|
| **Designed** | web page, mobile web, "print as shown", designed PDF | the theme's layout: one or two columns, images allowed | display labels; company descriptions allowed |
| **Print simplified** | "simplified and formatted for print" | the theme's type and color, forced to one column, normalized sizes, no images | fits the page better; still the theme's look |
| **ATS** | "Export for ATS": PDF + .docx | fixed, theme-independent (today's ATS layout, D-054) | ATS headings; title-first roles; no columns, images or descriptions; parser-safe fonts; full link addresses |

Privacy becomes its own switch instead of riding on the layout: **public** (web page and its downloads: no phone) or **send** (files you send: phone included). Today "send" and "ATS layout" are the same thing; they separate here.

The existing checks apply per profile: every profile must pass privacy; the ATS profile must also pass the parser checks (content order, letter spacing, .docx tabs) and, where available, the OpenResume run.

## Style system (proposed: D-070)

A **theme** = a layout template + a token set (D-013) + optional assets. Customization stays inside the system:

- **Fonts**: choose from curated pairs (heading + body), each tested to embed with true weight names and extract cleanly from PDFs (the lessons of D-045, D-048). No arbitrary font uploads.
- **Size**: presets (compact, regular, airy) that move the type scale and spacing together.
- **Color**: an accent from a palette or a custom value, checked for contrast against the page (at least 4.5:1 for text); ink and muted colors derived from it.
- **Density and margins**: presets, not free values.
- **Images**: a photo or logo slot and decorative elements where the layout defines them; designed outputs only.
- **Figma**: import a file's variables into a theme's tokens and its exported images into the theme's assets (phase 4). The layout itself stays code.

Today's look becomes the first theme ("Portfolio": single column, Archivo, raspberry). Phase 1 adds a two-column theme. Since D-072 these two are the only layouts: one column and two columns.

## Responsive by default

Because every section has a known structure and every theme's layout follows one contract, small screens are handled once, in the template, not per resume: two-column layouts collapse to one column in a defined order (contact, summary, experience, education, then the sidebar sections), dates drop under titles, contact details stack. The checks already verify phone width without sideways scrolling; they extend to every theme.

## Versions (D-066)

- **Autosave** stays (D-058): the working copy is always saved when valid.
- **Save version** creates a named save point: a snapshot of the library and variants in the data folder (`snapshots/<date>-<name>/`). The import creates the first, **Original**.
- **Restore** a save point (the current state is saved as a point first, so restore is undoable). **Compare** any two (before/after), starting with Original vs now.
- Files underneath, so git keeps working; commits stay manual (D-058).

## Architecture changes

| Area | Change |
|---|---|
| Schema | Library v2: `contact` explicit; new types (certifications, awards, projects, custom); variants list sections with type + label; a variant names its theme and style overrides. A migration converts current data; validation covers both versions during the change. |
| Render model | Takes a profile (designed, print-simple, ATS) and an audience (public, send) instead of one build kind. |
| Templates | Designed templates per theme (single-column, two-column); one shared ATS template; a print-simple mode per theme. `data-section` attributes for highlighting. |
| Style | Theme manifests (layout + tokens + assets); curated font registry; contrast checks in validation. |
| Editor | Sections list with labels and highlight; style panel; preview view switcher; variant actions; versions panel. |
| Import | Upload, text extraction, Claude call (server side of the dev API, key in an environment variable), review screen, Original snapshot. |
| Build | Exports per profile and audience; checks per profile; publish unchanged. |

## Roadmap

| Phase | Scope | Done when |
|---|---|---|
| **1. Designed vs ATS split** (built 2026-11-25, D-071) | Section model v2 and migration; output profiles with privacy as a separate switch; ATS headings vs display labels; theme system with curated fonts, size presets and accent color; a two-column designed theme with responsive collapse; editor sections list with labels and highlight, and a style panel | Both of Brian's variants render in a two-column designed theme with "Areas of Expertise"/"Mission"-style labels, while the ATS export (PDF and .docx) passes every check and the OpenResume run at least as well as today |
| **2. Editor essentials** | Variant builder (pick, reorder, reword; was M2c); duplicate, rename, delete variants; preview views and page markers (was M2d); downloads and publish from the editor (was M2e); save versions, restore, compare | The 15-minute one-off test (from the M2 scope) passes in the editor |
| **3. Import and onboarding** | Landing page with how it works; drop a resume; AI parse with review; loading experience; Original save point; before/after view | Brian's old Google Doc PDF imports into a correct library in one sitting, with every section reviewed |
| **4. Figma and hosting** | Figma variables and images into themes; hosting for other people (accounts, database storage behind D-012, server-side API) | Decided after phase 3 |

Each phase ends with Brian's design markup and a changelog entry with evidence, as before.

## Risks

- **Designed PDFs still reach ATS.** Recruiters sometimes upload whatever PDF they have. Mitigation: label downloads ("Designed PDF", "ATS PDF"), make the ATS PDF the default "send" file, and keep the designed templates as parser-friendly as the design allows (real text, reading order, true font names).
- **Scope.** This is now a product, not a pilot. Mitigation: phases end in something usable; hosting stays out until phase 4.
- **AI import accuracy and privacy.** Mitigation: review before save, uncertain fields flagged, explicit start, original file kept.
- **Theme freedom vs standards.** Mitigation: themes are code and tokens with tested constraints; users choose within them.

## Decisions this changes

- D-005 (single column) → replaced: designed themes may use columns; the ATS export stays single column (D-069).
- D-007 (no AI) → replaced for import only (D-065).
- D-004 (Figma deferred) → still deferred, now scoped to phase 4 (variables and images, not layouts).
- D-001 (me now, others later) → refined by D-064.
- D-049, D-052 (parser-driven wording) → become display-label choices once ATS headings are separate (D-068).
- M2c–M2f → folded into phase 2.
