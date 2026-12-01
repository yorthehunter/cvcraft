# Changelog

All notable changes to this project. Format based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Decisions are in [docs/decision-log.md](docs/decision-log.md).

## [Unreleased]

### 2026-12-01 — Published phase 1
- Ran `pnpm run publish-site` from commit 8bf01b6 with the data in `../cvcraft-data` as it stands, including its uncommitted edits. Every check passed: ATS PDFs, designed PDFs and .docx 80/80 (Design Leadership) and 81/81 (Design Systems) blocks in order, the two-column Design Systems PDF in order per column, the phone absent from all 14 public files, send files 80–82/82.
- Live: Design Systems uses Two columns with "Areas of Expertise" and "Mission"; Design Leadership uses One column. Each version now also has `ats/` and `print/` pages and offers PDF, ATS PDF and Word.
- Verified after GitHub Pages deployed: the root, both versions, their `ats/` and `print/` pages, and the ATS PDF and Word downloads all return 200.
- README status updated.

### 2026-12-01 — Open source: licence, contributor setup, sample by default
- Added an MIT licence (`LICENSE`; the bundled Archivo fonts stay under the SIL Open Font License) and `CONTRIBUTING.md`.
- Rewrote the README for people other than Brian: quick start, using your own resume folder, commands, outputs, docs.
- A fresh clone now runs: with no `../cvcraft-data` and no `$CVCRAFT_DATA`, `pnpm dev`, validate, export and check use the fictional sample in `sample-data/` and print a notice. An explicit data folder that doesn't exist is still an error.
- `pnpm run publish-site` now refuses to publish the sample.
- GitHub Actions (`.github/workflows/ci.yml`) validates and exports the sample on pushes to `main` and on pull requests. The export finds Chrome in the usual Linux locations too.
- Tested: with Brian's data present, validate still reads `../cvcraft-data`; in a copy of the repo without it, validate, the dev server (root, a version page and the editor all 200) and the full export used the sample, and every output check passed; publish-site refused the sample both by fallback and with `CVCRAFT_DATA=sample-data`; a missing explicit folder failed. The CI workflow hasn't run yet (nothing pushed).
- Decision log: added D-074 (open source) and D-075 (proposed: a browser app on the root page, after the 2026-12-08 application).
- Follow-up after pushing: GitHub read the licence as "Other" because LICENSE also carried a note about the font licences. LICENSE is now the plain MIT text; the font note moved to the README's Licence section.

### 2026-12-01 — Editor: no leftover focus after dragging a card
- Brian saw a card look active after a drag, as if he were hovering over the section that had changed places. Pressing the drag handle focused it, and cards were tracked by position, so after the drop that focused handle stayed in its slot, which now held the displaced section.
- Cards now follow their section (ids from the section type and library ref instead of position), a mouse drag clears focus when it ends, and a card's focus style shows only for keyboard focus. Keyboard drags keep focus on the moved card, so you can keep moving it.
- Tested on a scratch copy of the real data: after a mouse drag nothing is focused and only the card under the pointer shows hover; after a keyboard drag focus stays on the moved card at its new place.

### 2026-12-01 — Editor: dragging a card no longer counts as a click
- Brian found that dragging a section card also scrolled the preview to it. A mouse drag ends in a mouse-up, which the browser turns into a click on the card under the pointer. The editor now ignores clicks during a drag and for 300 ms after it, and hovering other cards while dragging doesn't outline them. The section being dragged stays outlined, including at its new place after the drop, without scrolling.
- Tested on a scratch copy of the real data: mouse drags to the bottom of the list left the preview at the top; a deliberate click afterwards still scrolled to the section; keyboard drag still works and announces the drop.

### 2026-11-30 — Editor: calmer section cards, drag to reorder
- Brian found the preview jumping around while he moved the mouse over Sections & labels. Hovering or focusing a section card now only outlines that section in the preview; the preview scrolls only when you click a card or its ◎ "Show in the preview" button.
- The ↑/↓ buttons are replaced by a drag handle on each card (dnd-kit). Mouse: drag the handle. Keyboard: focus the handle, Space to pick up, arrows to move, Space to drop (Escape cancels), with screen-reader announcements. In two-column versions each column reorders on its own; the other column's sections keep their places in the saved order.
- Cards sit 8px apart.
- Tested: on a scratch copy of the sample, mouse and keyboard drags saved the expected order and the preview matched; on the real three-page resume, hovering never moved the preview, while a card click and the Show button scrolled to their sections. All export checks pass.

### 2026-11-30 — Fix: Ashby dropped the first letter of the email
- Brian reported Ashby reading "oru.design@gmail.com". ATS outputs now list each contact detail on its own labeled line ("Email: boru.design@gmail.com") as plain text, with no `mailto:`/`tel:` link annotations; designed outputs unchanged (D-073).
- Verified with pdf.js, the .docx text and OpenResume (email, exact phone, location, LinkedIn correct; all 10 roles now read separately). All export checks pass. Ashby itself not yet re-tested.

### 2026-11-30 — Fix: download buttons in the dev server
- Brian couldn't save a PDF from the dev server. The export writes the PDFs into `dist/`, so in `pnpm dev` the PDF and ATS PDF links returned 404; the Word link did too, because the dev router expects a trailing slash (`trailingSlash: "always"`).
- The dev plugin now prints a PDF on request from the page it belongs to (designed page for the PDF, `ats/` page for the ATS PDF; public audience, so no phone number) and routes Word requests to the generated file. It runs before Astro's own middleware, and accepts paths whether or not Astro has already removed the `/cvcraft` base. Dev only; the published build is unchanged.
- Verified for both versions: designed PDF (3 pages, display labels), ATS PDF (standard headings), Word file; no phone number in either PDF; unknown versions still 404.

### 2026-11-27 — Two layouts; sections grouped by column
- Layouts are now just "One column" and "Two columns" (were "Portfolio" and "Columns"; data ids unchanged); the Style panel calls the choice Layout. No further layouts planned (D-072).
- Sections & labels in two-column mode shows the main column's sections above the side column's, each reorderable within its column; a note shows the one-column order the ATS and print-simplified versions use. One-column versions keep a single list.
- Tested on a scratch copy of the sample: grouping, reordering within the side column (preview matches), one-column list, Layout choice.
- Decision log: added D-072.

### 2026-11-27 — Fix: headline scrolled sideways on phones
- Brian found the default headline didn't wrap on phones. Cause: the 2026-11-24 "AI-first" fix kept each phrase on one line, and the " • " separators used `white-space: pre`, which also forbids breaking at their spaces, so the headline had nowhere to wrap (765px wide at a 320px screen). Separators now use `pre-wrap` (spaces kept for parsers, breaks allowed) and each phrase is an inline block that wraps as a unit.
- Verified: no sideways overflow at 320, 360, 375 and 414px on both versions; "AI-first" stays whole.
- The re-export then flagged the Design Leadership designed PDF: the slightly different line breaks moved a page break into Built's company description, and the PDF wrote the side column between its two lines. Fixed twice: short paragraphs (company descriptions, role summaries) no longer split across pages in print, and the checker now checks each column with the other column's text taken out (tested: a page-break split passes; reordered main or side text and missing text fail). All files pass.
- Added `.nvmrc` (22) and `engines: node >=20`: this shell had started resolving Node 14, which can't run the export.

### 2026-11-26 — Editor: highlight clears outside Sections
- Leaving Sections & labels (for Style or any library form) now removes the section outline in the preview and scrolls it back to the top. Reported by Brian. Saves and reloads while on another view keep the preview's scroll position.

### 2026-11-25 — Phase 1: designed vs ATS split
- Section model v2: a registry of section types with fixed ATS headings, must-have flags, label suggestions and two-column regions; new stores for certifications, awards, projects and custom sections; `work` renamed `experience` (migration run on real and sample data).
- Output profiles: designed, print simplified and ATS, with privacy (public/send) separate. Each version now has a designed page, an ATS page and a print-simplified page; downloads are PDF (designed), ATS PDF and Word.
- Themes: Portfolio (the pilot look) and a new two-column Columns theme; curated style options (fonts, size, spacing, accent with contrast check).
- Brian's two versions switched to Columns with "Areas of Expertise" and "Mission" as designed labels; the ATS version prints "Skills" and "Summary". Not yet published.
- Editor: Sections & labels and Style per version; preview views (Designed, Print simplified, ATS, Phone); section highlighting in the preview.
- Checks compare each file with its own page, per column for two-column layouts, and fail on an empty comparison (a bug where every file passed with 0/0 blocks was found and fixed). All files pass; OpenResume results unchanged.
- The published build still ships no JavaScript.
- Decision log: added D-071; D-068 to D-070 implemented, awaiting review.

### 2026-11-25 — Product direction: designed + ATS from one source
- Brian described the fuller tool (landing, import, editor with preview modes, versions, ATS export, themes, sections with display labels, responsive by default, variant actions). Written up as `docs/product-spec.md`: journey, section model, output profiles, style system, versions, architecture changes, four-phase roadmap, risks.
- Brian's calls: built for himself now but designed to host later; AI import with review; designed vs ATS split first; in-app save points.
- Decision log: added D-063 to D-070. D-005 replaced (designed themes may use columns; ATS stays single column), D-007 replaced for import, D-004 scoped to phase 4, D-001 refined. M2c–M2f folded into phase 2.

### 2026-11-24 — M2b: the editor and library forms
- New editor at `/cvcraft/editor/` (dev only): library navigation with problem badges, a form per part of the library, and a scaled live preview of the real page that refreshes after each save.
- Edit and add profile, links, summaries, employers, roles, bullets, education, skills, tools and courses. Generated, permanent ids. Each bullet shows which variants use it.
- Autosave when valid; problems shown next to fields in plain language, in the navigation and in a Checks list.
- Safe deletes: anything a variant names is removed from those variants too, after a confirmation that lists them, as one undoable step.
- Undo/redo for the session.
- The editor, the send preview and React load only in `astro dev`; the published build ships no JavaScript.
- Tested on a scratch copy of the sample data: edit and autosave with preview refresh; invalid date refused with the file untouched; new bullet with generated id; delete of a variant-named bullet with confirmation; undo, redo and undo again returning both files byte-identical; new employer blocked until its role has a title. Real data untouched by testing.
- Fixed in testing: delete split across two undo steps; unlabeled add inputs and run-together accessible names; editor code and React runtime leaking into `dist/`.
- Decision log: added D-062.

### 2026-11-24 — M2a: shared core and the editor's dev API
- Moved validation, storage, PDF printing/reading, the export and the output checks into `core/` as functions; `scripts/` are now thin wrappers. Validation issues carry JSON Pointer paths for the editor.
- Storage: atomic writes in one stable JSON format (a bullet is always one line). Real and sample data reformatted once; content unchanged.
- Dev API (`core/dev-api.mjs`, dev server only): data, validate, save (validate-then-write), page map, check. Localhost + header + JSON required; private details never returned. API saves don't reload open pages; outside edits still do.
- Dev-only send preview at `/cvcraft/preview-send/<variant>/`; produces nothing in the static build.
- Fixed (privacy): builds started from inside the dev server inherited `NODE_ENV=development` and put dev-only pages (with the phone number) and files-only variants into `dist/`. Builds now force production, and the checks fail on either in the public build. Found while testing the check endpoint; nothing was published.
- Verified: real built pages byte-identical to before; script output identical; API tested end to end on a scratch copy of the sample data.
- Decision log: added D-059 to D-061.

### 2026-11-24 — M2 decisions
- Brian accepted the M2 scope's recommendations: React, autosave when valid, Claude-proposed editor design, manual git. The public demo is deferred until after M2e. Decision log: D-058.

### 2026-11-24 — M2 editor scoped
- Added `docs/m2-editor-scope.md`: goal and success criteria (no hand-editing; a tailored one-off in under 15 minutes; preview is the real output with exact page breaks; publishing still gated by every check), features, architecture (React island on a dev-only route, Vite middleware API, validate-then-autosave, exact page map by printing), editor design, out of scope, build steps M2a–M2f, risks and five open questions. Linked from the brief and README.

### 2026-11-24 — M4: live on GitHub Pages
- Renamed the working folder `resume-designer` → `cvcraft`; updated the data repo's schema links and the preview config.
- Scanned all 39 files for the public repo before the first commit: no phone number, Google Doc ID, work email or job-search notes.
- Created `yorthehunter/cvcraft` (public, code + sample data + docs) and `yorthehunter/cvcraft-data` (private, real resume data).
- Added `pnpm run publish-site`: export + checks, then only `dist/` (with `.nojekyll`) force-pushed to `gh-pages`.
- Site root now lists the listed resumes with headlines and a portfolio link (D-057).
- Published: https://yorthehunter.github.io/cvcraft/ . Pages build succeeded; root, both resumes, PDF and .docx return 200; live page loads its fonts and styles, has no phone number, and is indexable.
- Fixed: on phones, "AI-first" in the headline broke at its hyphen; headline phrases now stay whole.
- Decision log: added D-057.

### 2026-11-24 — Headline wording
- Design Leadership headline is now "Principal Product Designer • Design Engineer, Design Systems • AI-first • Enterprise SaaS" (the Doc reads "Principal Product Design • Design Engineer on Design Systems • …"). Decision log: D-056.

### 2026-11-24 — Synced with the updated Google Doc
- Design Leadership headline is now "Principal Product Design • Design Engineer on Design Systems • AI-first • Enterprise SaaS" (from the Doc, as written); Design Systems keeps its own.
- Both variants: Experience, Education, Professional Development, Tools, Skills & Expertise, Summary (the Doc's move of Areas of Expertise to the end, with Education kept after Experience).
- Kept CVCraft's parser wording where the Doc still has the older text (headings, titles, degrees, school), and "workflows".
- Decision log: added D-055.

### 2026-11-24 — ATS layout for sent files (Workday round 2)
- Brian re-tested Workday with the revised send PDF and the .docx. Both misread the name the same way and still paired each job title with the next company; degrees now mapped.
- Sent files (send build) now use an ATS layout of the same template: name, contact line, headline; each role title first with dates, company on the next line, one entry per role; full link addresses. Web page and public downloads unchanged.
- OpenResume on the new send PDFs: all four Stitch Fix roles read separately with correct titles and dates; full LinkedIn address read as the URL. Its page-joining quirk still merges Built with Modern Health and loses Education.
- All output checks pass: 78/78 blocks in sent files, 81/81 in public files.
- Decision log: added D-054. Parse-test write-up has a round 2 table.

### 2026-11-24 — Workday upload fixes
- Brian's Workday test of the send PDF misread the name, shifted every job by one, put three sections into the last job, found no degrees, and invented "Mission College". Details in `docs/parse-tests.md`.
- Send files no longer include company descriptions (D-051); the web page and public downloads keep them.
- Section order is now Skills & Expertise, Experience, Education, Professional Development, Tools, Summary; "Mission" renamed "Summary"; degrees spelled out (D-052).
- Print keeps Education, Professional Development and Tools on one page each (D-053).
- Checked: the name's font maps to text correctly, so the Workday name failure isn't an encoding problem; cause still unknown.
- OpenResume still reads name, contact, sections, titles and skills correctly; its page-joining quirk now merges Built with Modern Health and loses Education, both because they start a new page.
- Decision log: added D-051 to D-053; D-052 replaces D-031.

### 2026-11-24 — Fix: .docx dates ran into company names in Google Docs
- Brian opened a .docx in Google Drive and saw "Tive12/2024–Present". Cause: the renderer put a tab *character* inside the text, which isn't a tab in .docx (Word shows a space, Google Docs drops it). Dates now follow a real `<w:tab/>` element, aligned by the existing right tab stop at the margin.
- `pnpm check` now fails any .docx with a tab character inside text. It flagged 12 in each old file and passes the new ones.
- Confirmed in Google Docs: uploaded the public Design Systems .docx (no phone) to Drive, converted it to a Google Doc, exported a PDF and rendered it. All 12 dates sit at the right margin. The test file was then moved to trash.
- Also fixed: employer and role dates came out bold in Google Docs (inherited from the heading style); date runs now turn bold off.
- Word itself still not checked.

### 2026-11-24 — Title punctuation for parsers
- Team qualifiers now follow an en dash instead of a comma (Built and Modern Health "Staff Product Designer – Platform", and the three Stitch Fix titles); Anomalie unchanged. Brian found OpenResume dropping the Built and Modern Health titles from the send PDFs; it now reads a title for all 7 employers.
- Tested an en dash, parentheses and a pipe on scratch copies first; all three fixed it.
- Decision log: added D-050. Parse-test write-up updated.

### 2026-11-24 — M3: third-party parser test (OpenResume)
- Added `scripts/openresume-parse.mjs`, which runs the open-source OpenResume parser locally on our PDFs. Upstream code unmodified except for a Node PDF reader and one stubbed constant; the code was read before running (no network, file or eval calls).
- First run misread the name ("AREAS"), location, phone, two headings, most job titles, bullets and education. After the fixes below: name, email, phone (send only, exact), location and URL correct; 5 of 6 sections; skills found; 5 of 7 job titles; exact bullet counts for single-role employers; both degrees with schools. Write-up with before/after table in `docs/parse-tests.md`.
- Fonts: switched Archivo to the Archivo project's own static files (bundled, SIL OFL 1.1). Fontsource's files, variable and static, are named "ArchivoSemiBold" at every weight inside PDFs, so parsers read all text as bold.
- Template: section headings and contact line moved from Space Mono to Archivo (Space Mono splits into one PDF text item per word); bullets are now a real "•" character in raspberry; contact details no longer wrap mid-item (the phone number was splitting across lines); education puts the school on its own line under the degree (web page and .docx).
- Content (Brian's calls): "Areas of Expertise" → "Skills & Expertise"; MS school → "California University of Pennsylvania (now PennWest California)". The Google Doc has not been updated to match.
- Known parser limits left as is: titles followed by a comma, several roles under one employer (Stitch Fix), a section starting at the top of a page.
- Decision log: added D-047 to D-049; D-037 refined by D-048.

### 2026-11-24 — M3: PDF and .docx outputs
- Added the .docx renderer (`templates/single-column/docx.ts`), built from the render model with Word's Title and Heading 1–3 styles, a real bulleted list, right-aligned date tabs and the template's tokens. Served at `/<variant>/<name>-resume-<variant>.docx`; works in `pnpm dev` too.
- Added `pnpm export`: validate, public build with PDFs printed by headless Chrome into `dist/`, send build with PDFs and .docx in `send/`, then checks. Takes about 8 seconds.
- Added `pnpm check` (`scripts/check-outputs.mjs`): content and order of every PDF and .docx against the page (79/79 blocks for both variants), letter-spacing detection, privacy scan of the public build, private fields required in send files, page counts. Shown to catch a planted send PDF in `dist/` and spaced-out heading text.
- Fixed two parser problems the checks found (D-045): bullets were positioned, which put every bullet after the page's headings in the PDF text stream (27/79 in order before the fix); section headings were letter-spaced and extracted as "E X P E R I E N C E". Both PDFs look the same after the fix.
- Fixed: the .docx body fell back to Times 12pt in macOS Quick Look; every run now carries its font, size and color (D-043).
- Fixed: the first export hung because Chrome was started with a blocking call while the same process served the pages.
- Send builds now render files-only variants (for their files); the public build still skips them. Verified with the sample's files-only one-off.
- Download buttons on the published pages now resolve to real files.
- Decision log: added D-043 to D-046.
- Not done yet: OpenResume parser run and a real ATS upload; .docx not yet opened in Word or Google Docs (Quick Look ignores right tabs and restyles links).

### 2026-11-24 — Template revision 1: no page limit, more whitespace
- Removed the 2-page limit. `page.maxPages` is now an optional per-variant target; both real variants have none.
- Increased whitespace: line height, gaps between sections, employers, positions and bullets, and page margins. Body text back to 9.5pt. Both variants now print about 2½ pages.
- Fixed: phone-layout rules also applied to print (a printed page is narrower than 900px), which stacked the contact line and education rows in the PDF. Those rules now apply to screens only. Earlier PDFs in this changelog had this bug.
- Decision log: D-041 replaces D-008d; D-042 replaces D-039.

### 2026-11-24 — M1: template proposal and renderer
- Added the Astro renderer: loads the library and a variant, resolves every ref into a render model, and builds one static page per published variant (files-only variants are skipped; dev shows them for preview).
- Added the single-column template (`templates/single-column/`) in the portfolio's type and color, with all visual values in `tokens.json` (W3C Design Tokens) and a small transform that turns tokens into CSS variables.
- Two reading modes from one stylesheet: a US Letter sheet on wide screens and in print, and a flowing phone layout.
- Semantic, parser-friendly markup: one `h1`, `h2` sections, `article` per employer, real list bullets, `<time>` dates, real-text separators, schema.org Person JSON-LD; unlisted variants and send builds get `noindex`.
- Public and send builds: verified the phone number is absent from the public build and present only in the send build.
- Download PDF / .docx buttons (screen only). The files themselves arrive in M3, so the links 404 until then.
- Print fit: both variants first printed 3 pages. After tightening spacing and moving body text to 9.25pt, both print 2 pages with page 2 about 96% full.
- Mobile: checked at 375px with no sideways scrolling; fixed contact separators wrapping to line starts by stacking contact details on phones.
- Added a `cvcraft-dev` entry to the workspace's preview launch config (port 4330).
- Decision log: added D-035 to D-040.

### 2026-11-24 — M0: schema and content
- Added JSON Schemas for the library, variants and private contact details (`schemas/`).
- Added `pnpm validate`: schema checks plus cross-file checks (refs resolve to the right kind of item, bullets belong to their role, unique ids, stale rewordings, unused bullets). Tested by breaking a copy of the data on purpose: all six planted problems were caught.
- Added fictional sample data (`sample-data/`) with a listed variant and a files-only one-off that rewords a bullet.
- Set up the private data repo (`cvcraft-data`, sibling folder) with the real library from the resume Google Doc and two variants, Design Leadership and Design Systems. Both pass validation: 10 roles, 24 bullets, about 740 words each.
- Initialized git in both folders (nothing committed yet).
- Decision log: added D-026 to D-034; D-030 replaces D-022.
- Brief: updated the architecture and data model to match what was built; M0 marked done.

### 2026-11-24 — Open questions answered
- Named the project CVCraft; published URL will be `yorthehunter.github.io/cvcraft/`.
- Set the pilot target to 2026-12-08 and reordered the build: schema and content, template, outputs, publish, then the structured editor.
- Split the repo setup: public code with a fictional sample resume, real resume data in a private repo.
- Added PDF/.docx download buttons, a Tools section, and a per-variant sharing setting (listed, unlisted, files only).
- Resolved a conflict between download buttons and keeping the phone number off the web with two builds: public (no phone) and send (with phone).
- Decision log: added D-016 to D-025; D-021 replaces D-011; D-006 refined by D-024.
- Brief: rewrote scope, architecture diagram, milestones with dates, risks, and what's still needed.

### 2026-11-24 — Project scoped
- Added the pilot brief: problem, scope, success criteria, proposed architecture, data model sketch, milestones, risks and open questions.
- Added the decision log with 12 stated decisions (D-001 to D-008d) from the kickoff Q&A and 7 proposed defaults (D-009 to D-015) awaiting review.
- Added this changelog.
