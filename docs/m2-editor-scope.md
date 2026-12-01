# M2 — Structured editor: scope

Drafted 2026-11-24. Status: **M2a and M2b done (D-059–D-062). M2c–M2f superseded 2026-11-25: folded into phase 2 of the [product spec](product-spec.md) (D-067).** Items marked *(proposed)* were accepted as written, except the public demo, which is deferred.

## Why

The original problem was Google Docs: structure drifts, and every version is a separate document. CVCraft solved the output side (structured data, variants, one template, checked PDF/.docx, a live site). Editing is still hand-written JSON plus `pnpm validate`. That's fine for an engineer and nobody else. It doesn't deliver D-002 (a structured editor) or the "fast one-off" idea from kickoff.

## Goal and success criteria

A local editor where Brian changes the resume, builds variants and publishes without opening a JSON file or a terminal.

M2 is done when:

1. **No hand-editing.** Every change made to the real data since M0 (bullet wording, reordering, a new headline, section order, sharing settings) can be done in the editor.
2. **A one-off in under 15 minutes.** Starting from a job posting, build a tailored files-only variant (pick bullets, reorder, reword two, change the headline) and download its send PDF in under 15 minutes. This was a candidate success criterion at kickoff that wasn't chosen then; it fits M2.
3. **The preview is the output.** What the editor shows is the real template page, with page breaks matching the printed PDF.
4. **It can't publish anything broken.** Publishing still runs every existing check; a failed check blocks it, with the reason shown.

## Users and constraints

- One user, on their own machine, through the existing dev server (D-001, D-010). Nothing about the editor is deployed.
- Data stays in JSON files in the private repo, behind the storage interface (D-012). Git stays the history.
- One rendering path: the editor never draws its own imitation of the resume (D-040).

## What it does

### 1. Library editor
Edits the master content.

- **Profile**: name, default headline, email, location, profile links.
- **Employers → positions → bullets**: add, edit, reorder, remove. Dates use the stored precision (year or month/year).
- **Education, skills, tools, courses, summaries.**
- **Ids are generated, never typed.** A new bullet gets an id from its first words (`hl.tive.design-system`) and keeps it forever, even if the text changes. Variants refer to ids, so renaming one would break them.
- **Safe deletes.** Removing something that a variant uses shows which variants and asks before also removing it from them.
- **Usage at a glance.** Each bullet shows which variants include it. Unused bullets are marked (validation already reports them).

### 2. Variant builder
Edits one variant at a time, next to the library.

- **Pick and order.** A checkbox per employer, position and bullet; drag to reorder, with keyboard controls for dragging too. Choosing "everything, in library order" stays possible: that's how D-028's omitted lists work.
- **Reword for this variant.** Edit a bullet in place; it saves as an override with `overrideOf`. A "stale" badge appears when the library text later changes, with a one-click comparison and "use library text".
- **Variant settings.** Title, headline override, sharing (listed, unlisted, files only), section order and headings, the optional page target.
- **New variant.** Duplicate an existing one, or start empty. A one-off defaults to files only.

### 3. Live preview
- **The real page in a frame**: the same Astro route the site publishes, for the variant being edited.
- **Four views**: designed sheet (print), designed phone, ATS layout (what's sent), and public vs send build (whether the phone number shows).
- **Page breaks and count, exact.** After edits settle (about 2 seconds), the editor prints the variant with headless Chrome, as the export already does, and reads where each page starts. It then draws a marker at those points in the preview and shows the page count against any page target. Measuring the screen would only approximate the browser's break rules; printing gives the real answer (D-040).
- **Validation inline**: schema and cross-file problems shown next to the field they belong to, not in a terminal.

### 4. Outputs and publishing
- **Download** the PDF and .docx for the current variant: public or send build.
- **Check** runs the existing output checks (content order, letter spacing, .docx tabs, privacy) and lists results.
- **Publish** runs `publish-site` after a confirmation that names what goes live. It shows the live URLs when done. It never pushes anything else.
- **Git stays manual** *(proposed)*. The editor shows that there are uncommitted data changes, but committing is up to you. A "commit snapshot" button can come later.

## How it's built (proposed)

```
Browser: /cvcraft/__edit/  (dev only)        Dev server (Astro + Vite)
┌──────────────────────────────┐             ┌──────────────────────────────────┐
│ React island                 │  fetch      │ Vite middleware: /__cvcraft/api/*│
│  library forms               │ ──────────▶ │  GET  data      (library+variants)│
│  variant builder (dnd-kit)   │             │  PUT  data      validate, then    │
│  preview iframe ─────────────┼──┐          │                 write JSON        │
│  page markers, issues panel  │  │          │  POST pages     print → page map  │
└──────────────────────────────┘  │          │  POST check     export + checks   │
                                  │          │  POST publish   publish-site      │
                                  └────────▶ │ /cvcraft/<variant>/  real template│
                                             └──────────────────────────────────┘
```

- **Editor UI: React** (via `@astrojs/react`), only on a dev-only route, so it adds nothing to the published site *(proposed)*. Reasons: dnd-kit for accessible drag-and-drop, plentiful form tooling, and the most familiar stack for readers of the article. Alternatives: Svelte (smaller and also pleasant), or plain TypeScript (no dependency, more code).
- **API: Vite dev-server middleware**, the same mechanism as today's data-reload plugin, so no server adapter is needed and none of it exists in the static build *(proposed)*.
- **Saving: validate, then write.** Edits autosave after a short pause, but only when they pass schema and cross-file validation. Invalid edits stay in the editor with the problem shown, never on disk. The editor keeps an undo history for the session *(proposed: autosave; alternative: explicit Save)*.
- **Preview refresh**: a valid write already triggers the existing reload. The editor reloads only the preview frame and keeps its scroll position.
- **Refactors needed first**:
  - `validate.mjs` → a `validate(data)` function returning structured issues (field paths), used by the CLI, the API and the editor.
  - `export.mjs` / `check-outputs.mjs` → callable functions with progress events, so the editor can show progress.
  - Printing one variant to PDF and reading its page starts → a shared function (export and the page map both use it).
  - The storage interface (D-012) made real: `load()` / `save()` with the file implementation.

## Editor design

The editor looks like a tool, not a resume. Three columns on a wide screen: library/navigation, the form for whatever is selected, and the preview with its view switcher and page count. It uses the template's type and colors so it feels related, with denser spacing. *(Proposed: Claude designs it as a working page and Brian marks it up, as with the template.)*

Not designed for phones; the preview's phone view covers that output.

## Out of scope for M2

- AI anything: importing, tailoring to a posting, keyword checks (D-007). The variant builder is the groundwork for tailoring later.
- Figma import (D-004).
- Accounts, multiple users, hosting the editor (D-001).
- Rich text in bullets (bold, links): the schema has plain text only.
- New templates or a template switcher.
- Committing or pushing data from the editor (proposed above).

## Build order

| Step | What | Done when |
|---|---|---|
| M2a | Refactors + API | `validate`, export, checks and page map are functions; the dev API loads, validates and saves data; existing scripts and outputs unchanged (all checks pass) · **Done 2026-11-24** |
| M2b | Editor shell + library editor | Edit and add employers, positions, bullets, education, skills, tools, summaries; generated ids; safe deletes; inline validation · **Done 2026-11-24** |
| M2c | Variant builder | Pick, reorder, reword with stale detection; variant settings; duplicate/new variant |
| M2d | Preview + page map | Four preview views; exact page markers and count after edits settle |
| M2e | Outputs + publish | Download, check and publish from the editor, with confirmation and results |
| M2f | Design pass + timed test | Brian's markup applied; the 15-minute one-off test run and recorded for the case study |

Each step is usable on its own, so the editor is useful from M2b onward.

## Risks

- **Preview flicker on every save.** Reloading the frame after each autosave could feel jumpy. Mitigation: wait for typing to settle, keep scroll position, and if needed render a draft without saving (Astro's container API) as a later step.
- **Exact page map cost.** Printing takes about a second per run. Mitigation: only after edits settle, one run at a time, newest wins.
- **Autosaving into a git repo.** Many small writes is a lot of noise if committed blindly. Mitigation: git stays manual; the editor shows uncommitted changes.
- **Scope creep toward a product.** Multi-user and hosting are explicitly out; the storage interface keeps the door open without building it.

## Decisions (D-058)

1. **UI framework**: React.
2. **Saving**: autosave when valid.
3. **Editor look**: Claude proposes, Brian marks up.
4. **Public demo**: deferred; decide after M2e (optional M2g: read-only demo with the fictional sample).
5. **Git**: commits stay manual.
