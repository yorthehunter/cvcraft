# Decision Log

Every meaningful choice, with its reasoning, so the project can be explained later (portfolio case study, article).

**Source** says where a decision came from:
- **Stated** — Brian decided it.
- **Defaulted** — Claude recommended it and it stands until Brian accepts or changes it. Defaulted decisions start as *proposed*.

**Status**: proposed, accepted, replaced, rejected. Decisions are never deleted; a changed decision gets a new entry that replaces the old one and points back to it.

---

## D-001 · Built for me now, others later
- **Date**: 2026-11-24 · **Source**: Stated · **Status**: Accepted, refined by D-064
- **Decision**: The pilot is single-user with no accounts, but avoids choices that would block other users later.
- **Why**: Fastest path to a working tool, while keeping the option to turn it into a product.
- **Affects**: data model (no hard-coded owner), storage interface (D-012).

## D-002 · Structured editor, not free text
- **Date**: 2026-11-24 · **Source**: Stated · **Status**: Accepted
- **Decision**: Content is edited as separate fields (role, company, dates, bullets), not as a free-form document or Markdown.
- **Why**: The core failure of Google Docs is structure that drifts. Fields make the structure impossible to break and give parsers consistent data.
- **Alternatives considered**: Markdown with conventions (fast, easy to break); paste and AI-structure (deferred with AI, D-007); raw JSON editing.

## D-003 · One master library; variants pick from it
- **Date**: 2026-11-24 · **Source**: Stated · **Status**: Accepted
- **Decision**: All roles and bullets live once in a master library. Each variant selects items, orders them, and may reword a bullet as a variant-only override.
- **Why**: Separate copies drift. A typo fixed in the master is fixed everywhere; a rewording stays local to the variant that needs it.
- **Alternatives considered**: independent copies; forks that pull master updates like a git merge.

## D-004 · Figma import deferred
- **Date**: 2026-11-24 · **Source**: Stated · **Status**: Accepted; scoped to phase 4 by the product spec (variables and images, not layouts)
- **Decision**: No Figma import in the pilot. Templates are hand-built first.
- **Why**: Get the core (structure, variants, output) right before automating the look.
- **Follow-up**: D-013 keeps templates token-driven so Figma variables can map onto them later.

## D-005 · Single-column first template
- **Date**: 2026-11-24 · **Source**: Stated · **Status**: Replaced by D-069 (designed themes may use columns; the ATS export stays single column)
- **Decision**: The pilot template is one column; hierarchy comes from type and spacing, not columns.
- **Why**: Most reliably parsed by ATS (reading order equals visual order) and reflows to mobile without rearranging.

## D-006 · Phone number only in sent files
- **Date**: 2026-11-24 · **Source**: Stated · **Status**: Accepted
- **Decision**: The public web page shows email, LinkedIn, portfolio and city. Phone appears only in PDF and .docx.
- **Why**: Keeps a personal number off a public, indexable page while still giving recruiters it in the files they receive.
- **Affects**: contact fields carry per-output visibility; repo visibility (resolved by D-018).
- **Refined by**: D-024, after download buttons (D-023) made some files public.

## D-007 · No AI features in the pilot
- **Date**: 2026-11-24 · **Source**: Stated · **Status**: Replaced for import by D-065; otherwise still in force
- **Decision**: No AI importing, tailoring or ATS checking in the pilot.
- **Why**: Keep the pilot about structure, layout and output quality. AI tailoring is a natural next phase once the library exists to pick from.

## D-008 · Outputs: web page, PDF, .docx
- **Date**: 2026-11-24 · **Source**: Stated · **Status**: Accepted
- **Decision**: Each variant produces a published web page, a PDF and a .docx. Plain text is out for now.
- **Why**: The web page is the primary artifact; PDF covers most uploads; .docx covers ATS and forms that parse Word best or require it.

## D-008a · Data in files under git
- **Date**: 2026-11-24 · **Source**: Stated · **Status**: Accepted
- **Decision**: Library and variants are JSON files in a git repo, validated by a schema.
- **Why**: Free version history, diffable changes, no infrastructure; easy to move into a database later.

## D-008b · Published under the portfolio domain
- **Date**: 2026-11-24 · **Source**: Stated · **Status**: Accepted
- **Decision**: Published variants live under the portfolio site; one-off variants are unlisted (not linked, `noindex`).

## D-008c · Pilot success criteria
- **Date**: 2026-11-24 · **Source**: Stated · **Status**: Accepted
- **Decision**: The pilot succeeds when (1) both real variants are rebuilt and one is used in an application, (2) PDF and .docx parse cleanly, (3) print and mobile look portfolio-grade. A sub-15-minute one-off was not chosen as a criterion.

## D-008d · US Letter, up to two pages
- **Date**: 2026-11-24 · **Source**: Stated · **Status**: Replaced by D-041
- **Decision**: Print targets US Letter, maximum two pages, with page-break markers and an overflow warning in the editor.

---

## D-009 · Build on the JSON Resume vocabulary
- **Date**: 2026-11-24 · **Source**: Defaulted · **Status**: Proposed
- **Decision**: Use JSON Resume field names where they fit, adding our own library/variant layer on top.
- **Why**: An open, widely used schema makes import/export with other tools possible and avoids inventing names for solved problems.
- **Alternatives**: fully custom schema (more freedom, no interoperability).

## D-010 · Editor runs locally; publishing is a static build
- **Date**: 2026-11-24 · **Source**: Defaulted · **Status**: Proposed
- **Decision**: The editor is a local dev server that reads and writes the JSON files. Published pages are static files.
- **Why**: Follows from file storage (D-008a) and single-user (D-001): no login, no server to secure, nothing editable online.

## D-011 · Publish as a GitHub Pages project site at `/resume/`
- **Date**: 2026-11-24 · **Source**: Defaulted · **Status**: Replaced by D-021
- **Decision**: A separate repo deployed with GitHub Pages, which serves it at `yorthehunter.github.io/<repo-name>/`, i.e. under the portfolio domain.
- **Why**: Meets D-008b without coupling the resume build to the portfolio's Astro build or touching the portfolio repo.
- **Note**: The repo name sets the URL path, so it's tied to the naming question.

## D-012 · Storage behind an interface
- **Date**: 2026-11-24 · **Source**: Defaulted · **Status**: Proposed
- **Decision**: The editor talks to storage through a small load/save interface; the pilot implements it with files.
- **Why**: Satisfies "others later" (D-001) at almost no cost now.

## D-013 · Templates take their look from a token file
- **Date**: 2026-11-24 · **Source**: Defaulted · **Status**: Proposed
- **Decision**: Each template reads type scale, color, spacing and page margins from a `tokens.json` in W3C Design Tokens format, the same format as the headless design system project.
- **Why**: Separates layout from look, makes new themes cheap, and gives future Figma import (D-004) a clear target: Figma variables map to tokens.

## D-014 · .docx is generated from data, not converted from HTML
- **Date**: 2026-11-24 · **Source**: Defaulted · **Status**: Proposed
- **Decision**: The .docx is built directly from the library/variant data using Word's built-in heading and list styles. It follows the template's type and spacing but is not a pixel match to the web/PDF version.
- **Why**: HTML-to-Word conversion produces fragile, oddly styled documents that parse badly. Word's native styles are what parsers expect; parsing matters more than visual parity in this format.

## D-015 · PDF is printed from the published page
- **Date**: 2026-11-24 · **Source**: Defaulted · **Status**: Proposed
- **Decision**: The PDF is produced by headless Chromium printing the web page with its print stylesheet.
- **Why**: One layout source: the PDF is exactly what "Print" in a browser gives, so the print preview, the browser print and the PDF never disagree.

---

## D-016 · Pilot usable within two weeks
- **Date**: 2026-11-24 · **Source**: Stated · **Status**: Accepted
- **Decision**: The pilot must be usable for a real application by 2026-12-08.
- **Why**: There's an application coming up that should go out with the new resume.
- **Affects**: build order (D-017).

## D-017 · Editor comes after the first application
- **Date**: 2026-11-24 · **Source**: Defaulted · **Status**: Proposed
- **Decision**: Build in the order M0 (schema, content) → M1 (template, renderer) → M3 (outputs) → M4 (publish), then M2 (structured editor). Until the editor exists, content is edited in the JSON files directly, checked against the schema.
- **Why**: Two weeks (D-016) isn't enough for everything. The application needs good output, not a good editor; the editor is the bigger build and benefits from using the renderer first.
- **Note**: This delays D-002 rather than replacing it. The structured editor is still part of the pilot.

## D-018 · Public code, private data
- **Date**: 2026-11-24 · **Source**: Stated · **Status**: Accepted
- **Decision**: The CVCraft repo (code, templates, docs, logs) is public. The real library and variants live in a separate private repo. The public repo ships a fictional sample resume.
- **Why**: The article and portfolio can link to real code and the decision log, while personal data and unpublished variants stay private.

## D-019 · Claude proposes the template; Brian refines
- **Date**: 2026-11-24 · **Source**: Stated · **Status**: Accepted
- **Decision**: Claude designs the first single-column template as a live page, based on the portfolio's type (Archivo, Literata). Brian marks it up and Claude revises.
- **Why**: Fastest route to a good design inside two weeks, and it keeps the resume visually tied to the portfolio.

## D-020 · Name: CVCraft
- **Date**: 2026-11-24 · **Source**: Stated · **Status**: Accepted
- **Decision**: The project is called CVCraft. The working folder is still `resume-designer` until the repo is created.

## D-021 · Publish at `yorthehunter.github.io/cvcraft/`
- **Date**: 2026-11-24 · **Source**: Stated (URL) + Defaulted (mechanics) · **Status**: Accepted (URL), Proposed (mechanics)
- **Replaces**: D-011.
- **Decision**: Published variants live at `yorthehunter.github.io/cvcraft/<variant>`. A local build combines the public code with the private data and pushes only the finished public pages to the CVCraft repo's `gh-pages` branch.
- **Why**: Brian chose the URL over a plainer `/resume/`, so one repo serves the code and the site. Pushing built pages keeps private data out of the public repo (D-018) and avoids needing a paid GitHub plan, which publishing Pages from a private repo requires.
- **Open**: what the root `/cvcraft/` shows (project page or redirect), decided in M4.

## D-022 · Sections: summary, experience, education, skills, tools
- **Date**: 2026-11-24 · **Source**: Stated · **Status**: Replaced by D-030
- **Decision**: The pilot supports five sections. Tools is separate from skills (e.g. Figma, Claude, React).
- **Alternatives considered**: selected work, speaking/writing.

## D-023 · Web page has PDF and .docx download buttons
- **Date**: 2026-11-24 · **Source**: Stated · **Status**: Accepted
- **Decision**: Each published page has PDF and .docx download links, hidden when printed. No other web-only content in the pilot.
- **Alternatives considered**: case-study links per role, expandable extra detail.
- **Conflict raised**: public downloads would expose the phone number (D-006). Resolved by D-024.

## D-024 · Two builds: public and send
- **Date**: 2026-11-24 · **Source**: Stated · **Status**: Accepted
- **Decision**: The public build (web page and its downloadable files) leaves the phone out. The send build (PDF/.docx exported for sending directly) includes it and is never published.
- **Why**: Keeps both D-006 (no phone on the web) and D-023 (download buttons).
- **Affects**: build pipeline; an automated check that no public output contains private fields.

## D-025 · One-off variants choose how they're shared
- **Date**: 2026-11-24 · **Source**: Stated · **Status**: Accepted
- **Decision**: Each variant has a sharing setting: listed, unlisted (`noindex`, not linked), or files only (never published).
- **Why**: Some tailored versions are worth a link to send; others should only ever go out as an attachment.

---

## D-026 · One library file
- **Date**: 2026-11-24 · **Source**: Defaulted · **Status**: Proposed
- **Decision**: All library content lives in one `library.json` (about 200 lines), not one file per section as first sketched.
- **Why**: Until the editor exists (D-017), content is edited by hand. One file with one schema is easier to edit, search and validate. The editor can split it later if needed.

## D-027 · Employers hold positions
- **Date**: 2026-11-24 · **Source**: Defaulted · **Status**: Proposed
- **Decision**: An employer has one or more positions, and each position has its own bullets. This differs from JSON Resume, which repeats the company for every position.
- **Why**: The Stitch Fix tenure is 8 years and 4 titles under one company heading. Nesting matches how the resume reads, and an exporter can flatten it to JSON Resume.

## D-028 · Leaving out a list means "everything, in library order"
- **Date**: 2026-11-24 · **Source**: Defaulted · **Status**: Proposed
- **Decision**: In a variant, a section, employer or position with no list of picks includes every item from the library in library order. A list, when present, is exact.
- **Why**: Keeps variant files short and only as detailed as they need to be. The trade-off: a new bullet added to the library shows up in every variant that doesn't list bullets for that role. Validation reports unused bullets so nothing slips in or out unnoticed.

## D-029 · Two variants: Design Leadership and Design Systems
- **Date**: 2026-11-24 · **Source**: Stated (which variants) + Defaulted (how) · **Status**: Accepted (which), Proposed (how)
- **Decision**: M0 sets up Design Leadership and Design Systems only. The combined Player-Coach Google Doc isn't kept as its own variant. Both use the Google Doc's current wording. Bullet order comes from the older track-specific .docx files. Leadership keeps the Doc's headline; Systems reorders the Doc's three headline phrases to lead with systems.
- **Open**: three calls listed in each variant's `notes` (Systems headline, Modern Health bullet order, one Anomalie rewording taken from the old Leadership .docx).

## D-030 · Six sections, adding Professional Development
- **Date**: 2026-11-24 · **Source**: Stated · **Status**: Accepted
- **Replaces**: D-022.
- **Decision**: Sections are summary, skills, experience, professional development, tools and education.
- **Why**: The Google Doc lists the Maven AI course, and recent AI training supports the positioning.

## D-031 · Mission stays at the end
- **Date**: 2026-11-24 · **Source**: Stated · **Status**: Replaced by D-052 (renamed Summary; still at the end)
- **Decision**: The first-person Mission text is stored as a summary and shown as the last section, under the heading "Mission", as in the Google Doc.
- **Alternatives considered**: summary at the top (where parsers and readers usually expect it); stored but hidden.

## D-032 · No team size for Tive
- **Date**: 2026-11-24 · **Source**: Stated · **Status**: Accepted
- **Decision**: The Tive role keeps "a distributed product design team of senior designers" with no number.
- **Why**: Team-size figures elsewhere don't agree ("hired two designers", "four senior designers"); the resume avoids the conflict.

## D-033 · The Google Doc is the content source
- **Date**: 2026-11-24 · **Source**: Stated · **Status**: Accepted
- **Decision**: Library text is taken word for word from the resume Google Doc, not the older .docx files. The Doc already settles the degree (BA, Telecommunications, Penn State), MS school ("Cal U (now PennWest California)"), the personalized home result, and "first designer at Stitch Fix".
- **Normalizations made while structuring** (review):
  - Stitch Fix titles drop text that repeated the company: "Senior UX Designer, Expert-Use at Stitch Fix" → "Senior UX Designer, Expert-Use"; "Interaction Designer, Stitch Fix early-stage startup" → "Interaction Designer". The startup detail moved into the bullet, using the old .docx wording: "First designer at Stitch Fix, then an early-stage startup."
  - Added missing end periods to three company descriptions and the WMS bullet.
  - The phone number comes from the old .docx (the Doc no longer lists one) and lives only in `contact.private.json`.

## D-034 · Rewordings remember the original; validation checks links
- **Date**: 2026-11-24 · **Source**: Defaulted · **Status**: Proposed
- **Decision**: A reworded bullet stores the library text it replaced (`overrideOf`). `pnpm validate` warns when the library text has changed since, and fails on broken refs, bullets listed under the wrong role, duplicate ids and schema errors.
- **Why**: Delivers the "possibly stale" warning from the brief without needing an editor, and makes hand-editing JSON safe enough for the two-week window.

---

## D-035 · Contact links show the address, not a label
- **Date**: 2026-11-24 · **Source**: Defaulted · **Status**: Proposed
- **Decision**: LinkedIn and portfolio links show their short address (`linkedin.com/in/borudesign`, `yorthehunter.github.io`) instead of the Google Doc's "LinkedIn" and "Portfolio" labels. A profile can still set its own label.
- **Why**: Some parsers and plain-text pastes drop link targets. A visible address survives every output.

## D-036 · Renderer: Astro static site
- **Date**: 2026-11-24 · **Source**: Defaulted · **Status**: Proposed
- **Decision**: Pages are rendered by Astro 5 into static HTML. The dev server reloads the browser when files in the private data folder change, so hand edits show up immediately.
- **Why**: Same framework as the portfolio; its dev server is the natural base for the M2 editor, and static output deploys straight to GitHub Pages (D-021).

## D-037 · Template look: the portfolio's identity
- **Date**: 2026-11-24 · **Source**: Defaulted (Claude's proposal under D-019) · **Status**: Accepted, refined by D-048
- **Decision**: Name in Archivo Black; body in Archivo; section labels, contact line and dates in Space Mono; raspberry (#c4005c) only for section labels, separators and bullet squares; ink text on a white sheet. Fonts are self-hosted, so PDFs embed them.
- **Why**: Ties the resume to the portfolio a recruiter likely saw first, while keeping the page quiet: one accent color, hierarchy from weight and size.

## D-038 · One stylesheet, two reading modes
- **Date**: 2026-11-24 · **Source**: Defaulted · **Status**: Proposed
- **Decision**: Wide screens (900px and up) and print show a US Letter sheet with print sizes, zoomed 1.25× on screens 1200px and wider. Phones get a flowing layout with 16px text, dates under titles, and contact details stacked.
- **Why**: The desktop view is a faithful print preview with no separate code path, and the phone view is built for reading rather than shrinking a page.

## D-039 · Print body text at 9.25pt
- **Date**: 2026-11-24 · **Source**: Defaulted · **Status**: Replaced by D-042
- **Decision**: Print and sheet body text is 9.25pt with 1.3 line height and margins of about 0.44in top/bottom and 0.56in sides.
- **Why**: At 9.5pt both variants printed 3 pages, with only part of the Mission section on page 3. Tightening spacing first still left 5 lines over. At 9.25pt both fit on 2 pages, with page 2 about 96% full.
- **Alternatives**: shorten content, move Mission into the library only (D-031 keeps it), smaller margins.
- **Watch**: about two lines spare. Adding a bullet will likely push to page 3 until something else is trimmed.

## D-040 · Pagination: measure, don't polyfill
- **Date**: 2026-11-24 · **Source**: Defaulted · **Status**: Proposed
- **Decision**: No paged-media polyfill (Paged.js). The on-screen sheet uses print sizes and width, so its height predicts page count, and real page count is checked by printing with headless Chrome. Page-break markers in the editor (M2) will come from that measurement.
- **Why**: Resolves the M1 spike. A polyfill rewrites the DOM and would make the editor preview differ from the published page; measuring keeps one rendering path.

---

## D-041 · No page limit
- **Date**: 2026-11-24 · **Source**: Stated · **Status**: Accepted
- **Replaces**: D-008d.
- **Decision**: Printed resumes are US Letter with no page limit. A variant may set an optional page target (`page.maxPages`); the editor (M2) shows the page count and warns only when a variant runs past its own target.
- **Why**: Readability matters more than squeezing onto two pages. Fitting two pages had forced 9.25pt text and tight spacing (D-039).

## D-042 · More whitespace, 9.5pt body
- **Date**: 2026-11-24 · **Source**: Stated (more whitespace) + Defaulted (values) · **Status**: Proposed, awaiting review
- **Replaces**: D-039.
- **Decision**: Body text back to 9.5pt (D-039's only reason for 9.25pt was fit). Line height 1.3 → 1.45; space between sections 1.3 → 2.0em, between employers 0.85 → 1.35em, between positions 0.6 → 0.8em, between bullets 0.12 → 0.3em; page margins about 0.6in top/bottom and 0.65in sides. Small gaps under company lines and above bullet lists also grew.
- **Result**: both variants print about 2½ pages, with page breaks falling between employers or between bullets.

---

## D-043 · .docx uses Arial, set on every run
- **Date**: 2026-11-24 · **Source**: Defaulted · **Status**: Proposed
- **Decision**: The .docx uses Arial for text and Arial Black for the name instead of Archivo, and every text run carries its own font, size and color.
- **Why**: Recipients won't have Archivo installed, and Word substitutes unpredictably; Arial and Arial Black ship with Windows and macOS. Document-level defaults were ignored by macOS Quick Look (and can be by Pages and Google Docs), which fell back to Times at 12pt, so nothing is left to defaults.

## D-044 · Every export checks its own outputs
- **Date**: 2026-11-24 · **Source**: Defaulted · **Status**: Proposed
- **Decision**: `pnpm export` builds everything, then `check-outputs` extracts the text of every PDF (pdf.js) and .docx (mammoth) and requires every text block of the web page, in order. It also fails on letter-spaced text, on any private field found in a public file, and on any private field missing from a send file. Page counts are reported.
- **Why**: Turns "parses cleanly" into something checked on every change, not once. Uses cross-platform libraries rather than macOS-only tools.
- **Verified**: the checks were shown to fail on a planted send PDF in the public folder and on spaced-out heading text, and they caught two real problems on their first run (D-045).

## D-045 · Parser-safe CSS: no positioned text, no letter spacing
- **Date**: 2026-11-24 · **Source**: Defaulted · **Status**: Proposed
- **Decision**: Templates must not position elements that hold text (or their markers) and must not letter-space text.
- **Why**: Both broke the PDF for parsers while looking fine:
  - Bullets used `position: relative` for their square markers. Chrome paints positioned boxes after everything else, so in the PDF's text stream every bullet on a page came after that page's headings. A parser reading in order would have attached Tive's last bullets to Built. Only 27 of 79 blocks were in order. Markers are now inline boxes.
  - Section headings had 0.12em letter spacing. Text extractors read them as "E X P E R I E N C E", which a parser can't match to a section. Tracking is now 0.
- **Note**: the M1 oddity where Anomalie's dates appeared after its description in extracted text was the first problem.

## D-046 · Send files live in `send/`, files-only variants render only there
- **Date**: 2026-11-24 · **Source**: Defaulted · **Status**: Proposed
- **Decision**: The send build renders every variant, including files-only ones, prints PDFs, and keeps only the PDF and .docx in `send/<variant>/` (git-ignored). Its intermediate pages are deleted after the checks run. The public build skips files-only variants entirely.
- **Why**: Files-only variants need files but must never get a page (D-025); keeping send files out of `dist/` means a deploy can't pick them up.

---

## D-047 · Third-party parser test: OpenResume, run locally
- **Date**: 2026-11-24 · **Source**: Stated (run locally) + Defaulted (method) · **Status**: Accepted
- **Decision**: Test PDFs with the open-source OpenResume parser, run on this machine with `scripts/openresume-parse.mjs`. The upstream code runs unmodified except for a Node version of its PDF reader and a stub for one Redux constant. It's not part of `pnpm export`, because it needs a checkout of the OpenResume repo.
- **Why**: A parser written by someone else catches what our own checks can't. Running locally means the resume never leaves the machine. Full results in [parse-tests.md](parse-tests.md).

## D-048 · Parser-safe type and markers
- **Date**: 2026-11-24 · **Source**: Defaulted (fonts: Stated, official Archivo files) · **Status**: Proposed
- **Refines**: D-037.
- **Decision**:
  - Archivo comes from the Archivo project's own static files (Regular, Medium, SemiBold, Bold; SIL OFL 1.1, bundled in `templates/single-column/fonts/`). The variable font and Fontsource's files are named "ArchivoSemiBold" at every weight inside the PDF.
  - Section headings and the contact line use Archivo Bold and Archivo Regular. Space Mono is kept only for dates, because pdf.js splits Space Mono into one item per word whatever the CSS.
  - Bullets are a real "•" character in raspberry, drawn inline.
  - Contact details wrap only as whole units.
  - Education shows the school on its own line under the degree, on the web page and in the .docx.
- **Why**: Each fixed a field the OpenResume parser misread (name, phone, location, headings, job titles, bullets, education). The look changes slightly: round bullets instead of squares; sans-serif headings and contact line instead of mono.

## D-049 · Two wording changes for parsers
- **Date**: 2026-11-24 · **Source**: Stated · **Status**: Accepted
- **Decision**: The skills heading is "Skills & Expertise" (was "Areas of Expertise"). The MS school is "California University of Pennsylvania (now PennWest California)" (was "Cal U (now PennWest California)").
- **Why**: Parsers find a skills section by the word "skill" and a school by words like "University". These are the first wording changes to the Google Doc's text (D-033).
- **Google Doc**: left as is on purpose (Brian, 2026-11-24). CVCraft's library is now the more parser-friendly source; the Doc keeps the original wording.

---

## D-050 · Team qualifiers use an en dash
- **Date**: 2026-11-24 · **Source**: Stated · **Status**: Accepted
- **Decision**: A title's team qualifier follows an en dash, not a comma: "Staff Product Designer – Platform" (Built, Modern Health), "Lead Product Designer – Platform", "Lead Front End Engineer – Client Experience", "Senior UX Designer – Expert-Use" (Stitch Fix). Anomalie keeps "Principal Design Engineer, Head of Design", where the comma joins two roles.
- **Why**: OpenResume matches job-title words exactly after splitting on spaces, so "Designer," never matched and Built and Modern Health had no title (Brian confirmed this on the send PDFs). An en dash, parentheses and a pipe all fixed it on test copies; the en dash reads most like a team qualifier. Stitch Fix's titles already parsed and changed only for consistency.
- **Trade-off**: LinkedIn and Wellfound still use ", Platform". Same titles, different punctuation.

---

## D-051 · Sent files leave out company descriptions
- **Date**: 2026-11-24 · **Source**: Stated · **Status**: Accepted
- **Decision**: The send build (PDF and .docx you send directly) omits the one-line company descriptions. The web page and its public downloads keep them.
- **Why**: In Workday, the description line between the company and the job title ended each entry early. Every job shifted by one (job 1 = "Tive" with no title; job 2 = Tive's title paired with "Built Technologies"). Only Kemists and ModCloth, which have no description, were paired correctly.

## D-052 · Section order, Summary heading, spelled-out degrees
- **Date**: 2026-11-24 · **Source**: Stated · **Status**: Accepted
- **Replaces**: D-031.
- **Decision**: Sections run Skills & Expertise, Experience, Education, Professional Development, Tools, Summary. "Mission" is renamed "Summary" and stays last. Degrees read "Master of Science" and "Bachelor of Arts" instead of "MS" and "BA".
- **Why**: Workday didn't recognize Professional Development or Tools as headings and put them in the last job's description; with Education right after Experience, anything it misses lands after Education instead. It turned the MISSION heading after Education into a school ("Mission College"). It found both schools but no degrees, and maps spelled-out degrees more reliably.

## D-053 · Short sections stay on one page
- **Date**: 2026-11-24 · **Source**: Defaulted · **Status**: Proposed
- **Decision**: In print, Education, Professional Development and Tools don't split across pages.
- **Why**: Easier to read. It doesn't fix OpenResume's page-joining quirk (whatever starts a page merges into what came before; currently that's Education). That's accepted as a limit of that parser, since layout changes only move the problem.

---

## D-054 · Sent files use an ATS layout
- **Date**: 2026-11-24 · **Source**: Stated · **Status**: Accepted
- **Decision**: The send build renders the same template in an "ATS layout": name, then contact line, then headline; each role written title first with its dates, the company on the next line, then its bullets (Stitch Fix's four roles each repeat "Stitch Fix"); profile links shown as full addresses (`https://www.linkedin.com/in/borudesign`). The web page and its public downloads keep the designed layout. Together with D-051 (no company descriptions in sent files), sent files now differ from the web page on purpose.
- **Why**: Workday round 2, with both the PDF and the .docx:
  - It took the headline as the name in both formats, which rules out the PDF itself. Most likely it takes the line just above the contact details as the name.
  - It paired each job title with the company on the line after it, even without company descriptions. Company-first order shifts every job by one.
  - It left LinkedIn empty with the short address. The full address is an experiment, since Workday's rule isn't documented.
- **Kept**: the MS school stays "California University of Pennsylvania (now PennWest California)" (Brian's call), although Workday couldn't match it to its school list in the .docx.
- **Side effect**: OpenResume now reads all four Stitch Fix roles separately, with correct titles and dates.

---

## D-055 · Synced from the updated Google Doc
- **Date**: 2026-11-24 · **Source**: Stated · **Status**: Accepted
- **Decision**: Brian updated the resume Google Doc and asked for CVCraft to match it. Taken from the Doc:
  - **Headline**, for Design Leadership only: "Principal Product Design • Design Engineer on Design Systems • AI-first • Enterprise SaaS", written as in the Doc. It is now the library default; Design Systems keeps its own headline.
  - **Section order**: the Doc moved Areas of Expertise near the end. Both variants now run Experience, Education, Professional Development, Tools, Skills & Expertise, Summary. Education stays right after Experience for Workday (D-052); the Doc itself has it after Tools.
- **Not taken**, by Brian's choice: the Doc's pre-parser wording (Areas of Expertise and Mission headings, comma titles, MS/BA, "Cal U", "Expert-Use at Stitch Fix") and its one-word edit "AI-assisted review workflow" (CVCraft keeps "workflows").
- **Result**: all output checks pass. OpenResume reads both degrees with schools again; its page-joining quirk now merges Anomalie into Modern Health in the send PDF, where Anomalie starts page 2.

---

## D-056 · Headline reads "Principal Product Designer"
- **Date**: 2026-11-24 · **Source**: Stated · **Status**: Accepted
- **Refines**: D-055.
- **Decision**: The Design Leadership headline reads "Principal Product Designer • Design Engineer, Design Systems • AI-first • Enterprise SaaS". The Google Doc still says "Principal Product Design • Design Engineer on Design Systems • …".

---

## D-057 · Deployed: repos, deploy script, site root
- **Date**: 2026-11-24 · **Source**: Stated (deploy) + Defaulted (mechanics, root page) · **Status**: Accepted (deploy), Proposed (root page)
- **Decision**:
  - Code is the public repo `yorthehunter/cvcraft`; resume data is the private repo `yorthehunter/cvcraft-data` (D-018). The working folder is renamed from `resume-designer` to `cvcraft`, matching the URL path (D-020, D-021).
  - `pnpm run publish-site` runs the full export and checks, then force-pushes only `dist/` (plus `.nojekyll`, so GitHub keeps Astro's `_astro/` folder) to the `gh-pages` branch. A failed check publishes nothing.
  - The site root `/cvcraft/` lists the listed resumes (title and headline) with a link to the portfolio, in the template's fonts and colors. Unlisted and files-only variants never appear there.
- **Why**: Closes D-021's open questions. Rebuilding `gh-pages` from scratch on each publish keeps it a pure copy of the checked public build, with no history of earlier builds to leak from.

---

## D-058 · M2 editor: framework, saving, design, demo, git
- **Date**: 2026-11-24 · **Source**: Stated (Brian accepted the recommendations in the M2 scope) · **Status**: Accepted
- **Decision**:
  1. **React** for the editor UI, as an island on a dev-only route (`@astrojs/react`); nothing ships to the published site.
  2. **Autosave when valid**: edits write to the JSON files after a short pause only if they pass schema and cross-file validation; invalid edits stay in the editor with the problem shown. Session undo history.
  3. **Design**: Claude proposes the editor's look as a working page; Brian marks it up.
  4. **Public demo**: not in the core build. Decide after M2e whether to add a read-only demo with the fictional sample data (optional step M2g).
  5. **Git stays manual**: the editor shows uncommitted data changes but doesn't commit or push.
- **Why**: See [m2-editor-scope.md](m2-editor-scope.md). React for accessible drag-and-drop (dnd-kit) and familiarity for article readers; validate-then-write keeps broken data off disk; the demo had no firm recommendation, so it waits until the editor exists.

---

## D-059 · Shared core modules and stable JSON
- **Date**: 2026-11-24 · **Source**: Defaulted (M2a, under D-058) · **Status**: Proposed
- **Decision**: Validation, storage, PDF printing/reading, the export and the output checks live in `core/` as functions. `scripts/*.mjs` are thin wrappers that print what they printed before. The storage interface (D-012) is real: `loadData`, `mergeData`, `saveData`. Writes are atomic and use one stable JSON format: 2-space indent, short objects and arrays on one line, and any object of plain values (a bullet's id and text) always on one line, so editing a bullet is a one-line diff. Both data folders were reformatted once to this format (data unchanged).
- **Why**: The editor needs the same checks as the terminal, called as functions with structured results. Every issue now carries a JSON Pointer path (for example `/sections/1/items/0/positions/0/highlights/7`) so the editor can show it next to its field.
- **Verified**: built pages byte-identical to before the refactor; validator and checker output identical on real and sample data and on deliberately broken data (one intended change: an unreadable variant file is now named `variants/x.json`). The .docx can't be compared by hash: the docx library gives hyperlinks random ids on every build.

## D-060 · Editor dev API and send preview
- **Date**: 2026-11-24 · **Source**: Defaulted (M2a, under D-058) · **Status**: Proposed
- **Decision**: A Vite plugin (`core/dev-api.mjs`, dev server only) serves `/__cvcraft/api/`: `GET data`, `POST validate`, `PUT data` (validate, then write; 422 with issues if invalid), `POST pages` (exact page map by printing), `POST check` (full export + checks; one at a time). Requests must come from localhost, carry `X-CVCraft: 1`, and send JSON for writes; private contact details are never returned. API saves send a `cvcraft:data-saved` event instead of reloading open pages; outside edits still reload. A dev-only route `/cvcraft/preview-send/<variant>/` renders the send build (ATS layout, private fields) for previewing and measuring; it produces no pages in the static build.
- **Why**: What M2b–M2e need, without a server adapter or anything in the published site. The localhost/header/JSON rules stop other websites from reading or writing the data through the local server.
- **Tested** on a scratch copy of the sample data: guards (403 for missing header, foreign Origin or Host, non-JSON writes); invalid save refused with the file untouched; valid save writes only the changed file and flags a stale rewording; a repeat save writes nothing; new variant created; bad and mismatched ids refused; page map on public and send builds; reload behavior in the browser; check endpoint with its busy lock while the server keeps answering.

## D-061 · Builds started from the dev server are production builds; public pages are guarded
- **Date**: 2026-11-24 · **Source**: Defaulted · **Status**: Accepted
- **Decision**: The export sets `NODE_ENV=production` for its Astro builds. The output checks fail if the public build contains the dev-only `preview-send` pages or a page for any files-only variant.
- **Why**: Found in M2a testing: run from inside `astro dev` (as the editor's Check and Publish will), the child build inherited `NODE_ENV=development` and built dev-only pages and files-only variants into `dist/`. The preview pages contain the phone number. The run crashed before the existing privacy scan, which would also have caught the phone; the new guard catches the cause directly. Fixed and re-tested through the API.

---

## D-062 · Editor shell and library editor (M2b)
- **Date**: 2026-11-24 · **Source**: Defaulted (under D-058; design is Claude's proposal for Brian's markup) · **Status**: Proposed
- **Decision**:
  - **Where**: `localhost/cvcraft/editor/` in `pnpm dev`. The editor, the send preview and React itself are added by a dev-only integration in `astro.config.mjs`, not from `src/pages`, so a build never sees them. Verified: `dist/` contains no JavaScript at all.
  - **Layout**: three columns: library navigation (with problem badges), the form for what's selected, and a preview of the real page rendered at sheet width and scaled to fit. Same type and colors as the template, denser spacing. Desktop only.
  - **Library forms**: profile and links, summaries, employers → roles → bullets, education, skills, tools, courses. Each bullet shows which variants use it.
  - **Ids**: generated from the first words when an item is added (`hl.acme.partnered-operations-cut`) and never changed afterwards. Items are added by typing their first value, then Add.
  - **Saving**: autosave after a 0.7-second pause, only if the whole data set validates (D-058). Problems show next to their field in plain language ("Use a year (2024) or year and month (2024-12)…"), as badges in the navigation, and in a Checks list with "Go to".
  - **Deletes**: deleting something a variant picks by name asks first, naming those variants, then removes it from the library and those variants in one step. Variants that include it only by default need nothing.
  - **Undo/redo**: per session. Typing groups into one step per pause; adds, deletes and moves are always their own step. ⌘Z / ⇧⌘Z outside text fields.
- **Why**: Covers M2b's scope (edit and add everything in the library, generated ids, safe deletes, inline validation). The basic preview was cheap and makes the editor usable before M2d.
- **Found in testing and fixed**:
  - A delete was recorded as two undo steps (library, then variants), so one Undo left a variant pointing at a missing bullet. Now a single update.
  - "Add" inputs had no label (placeholder only); "To optional" and nav counts ran together for screen readers.
  - The build shipped the editor's code and React's runtime (unreferenced) because Astro bundles every interactive component under `src/pages`. Fixed with the dev-only integration above.

---

## D-063 · The product: one source, a designed version and an ATS version
- **Date**: 2026-11-25 · **Source**: Stated · **Status**: Accepted
- **Decision**: CVCraft's core feature is producing a designed version for people (columns, imagery, custom section names) and an ATS-optimized version for machines from the same content, without either compromising the other. Brian described the fuller tool: landing page with resume drop and how-it-works; import with a loading experience; an editor opening on the current resume, with a preview (variants, PDF/.docx, print as shown or simplified, web and mobile), save and versions, ATS export, themes and systematized style tweaks, a sections list with must-have and optional sections, standardized ATS ids with user-chosen display labels, responsive by default, and variant actions (duplicate, rename, delete). Full spec: [product-spec.md](product-spec.md).
- **Why**: The pilot showed every design choice that pleased a reader cost something in a parser (parse-tests.md). Separating the two outputs removes the trade-off.

## D-064 · Audience: Brian now, built to host later
- **Date**: 2026-11-25 · **Source**: Stated · **Status**: Accepted
- **Refines**: D-001.
- **Decision**: Local and single-user for now, but landing, import, editor and versions are designed as a hosted product would design them, so opening to others is a deployment and storage change. The app (local, hostable later) and the published resumes (static pages) stay separate surfaces.

## D-065 · Import: AI parse with review
- **Date**: 2026-11-25 · **Source**: Stated · **Status**: Accepted
- **Replaces**: D-007 for import only.
- **Decision**: A dropped PDF or .docx is extracted locally, then Claude maps the text into the library schema. Each section is reviewed (accept, fix, drop) before anything is saved; uncertain fields are flagged. The resume text goes to the Anthropic API only when an import is explicitly started. The uploaded file and the confirmed result become the Original save point.

## D-066 · Versions: in-app save points
- **Date**: 2026-11-25 · **Source**: Stated · **Status**: Accepted
- **Decision**: Autosave stays. "Save version" makes a named snapshot of the library and variants in the data folder; the import creates the first ("Original"). Restore (undoable, by saving the current state first) and compare any two. Files underneath, so git still works; commits stay manual (D-058).

## D-067 · Next: the designed vs ATS split
- **Date**: 2026-11-25 · **Source**: Stated · **Status**: Accepted
- **Decision**: Phase 1 of the product roadmap is the designed vs ATS split: section model v2 with ATS headings and display labels, output profiles, the theme system, a two-column designed theme, and the editor's sections list and style panel. Editor essentials (variant builder, preview views, versions, publish from the editor) follow in phase 2; import and onboarding in phase 3; Figma and hosting in phase 4. M2c–M2f are folded into phase 2.

## D-068 · Section model v2: types, display labels, ATS headings
- **Date**: 2026-11-25 · **Source**: Defaulted (from Brian's description) · **Status**: Proposed; implemented in phase 1 (D-071), awaiting Brian's review
- **Decision**: Every section has a fixed type, a display label chosen by the user (with suggestions) and a structure per type. Must-have: contact, experience, education. Often-have: summary, skills, tools, certifications, professional development, awards, projects. Optional: custom. Designed outputs show the display label; ATS outputs always show a fixed heading per type (Experience, Education, Summary, Skills, Technical Skills, Certifications, Professional Development, Awards, Projects, Additional Information). Section ids in the markup are the type. Must-haves can be hidden from a variant only with a warning.
- **Why**: Lets the designed version say "Areas of Expertise" or "Mission" again (the parser compromises in D-049 and D-052) while the ATS version says what parsers recognize.

## D-069 · Output profiles: designed, print simplified, ATS; privacy separate
- **Date**: 2026-11-25 · **Source**: Defaulted · **Status**: Proposed; implemented in phase 1 (D-071), awaiting Brian's review
- **Replaces**: D-005.
- **Decision**: Three profiles. Designed: the theme's layout (columns and images allowed) for web, mobile, print as shown and the designed PDF. Print simplified: the theme's look forced to one column with normalized sizes. ATS: a fixed, theme-independent layout (today's ATS layout, D-054) for the ATS PDF and .docx. Privacy (public vs send) becomes its own switch rather than riding on the ATS layout. Checks run per profile; the ATS profile must also pass the parser checks.

## D-070 · Style system: themes with constrained customization
- **Date**: 2026-11-25 · **Source**: Defaulted · **Status**: Proposed; implemented in phase 1 (D-071), awaiting Brian's review
- **Decision**: A theme is a layout template + a token set (D-013) + optional assets. Users choose a curated font pair (each tested for true weight names and clean PDF extraction), a size preset, an accent color (contrast-checked, at least 4.5:1) and a density preset. Images live in layout-defined slots, designed outputs only. Figma imports variables and images into themes in phase 4. Today's look becomes the first theme, "Portfolio"; phase 1 adds a two-column theme.
- **Why**: "Keep all of these systematized, not super generic": choices stay inside tested limits, so every combination stays readable, printable and parseable where it needs to be.

---

## D-071 · Phase 1 built: designed vs ATS split
- **Date**: 2026-11-25 · **Source**: Defaulted (implementing D-067 to D-070) · **Status**: Proposed, awaiting Brian's review
- **Decision**:
  - **Section registry** (`core/sections.mjs`): one table of section types with ATS heading, must-have flag, two-column region, library store and label suggestions, read by validation, the renderer, the .docx and the editor.
  - **Schema**: new library stores (certifications, awards, projects, custom sections); variant section type `work` renamed `experience` (one-time migration, `scripts/migrate-v2.mjs`, run on both data sets); variants may name a `theme` and `style` (font pair, size, density, accent). Validation warns when a must-have section is missing and fails an accent below 4.5:1 on white.
  - **Render model**: profile (designed, print-simple, ATS) and audience (public, send) replace the single build kind. Privacy now follows the audience, not the layout.
  - **Pages and files** per variant: designed page `/<variant>/` with its designed PDF; ATS page `/<variant>/ats/` with the ATS PDF (`…-ats.pdf`) and the .docx; print-simplified page `/<variant>/print/`. Public pages offer PDF, ATS PDF and Word. Only the designed page of a listed variant is indexable.
  - **Themes** (`core/themes.mjs`): Portfolio (one column, the pilot's look) and Columns (main column: summary, experience, projects, custom; tinted side column: education, skills, tools, certifications, courses, awards; teal accent). Main column first in the markup, so reading order, PDF text and the phone layout run main → side. Style options are curated: two font pairs, three sizes, three densities, four palette accents or a contrast-checked custom color.
  - **Brian's variants** now use Columns with the Google Doc's labels, "Areas of Expertise" and "Mission", in the designed version; the ATS version prints "Skills" and "Summary". (Not yet published.)
  - **Editor**: a Version area with Sections & labels (display label with suggestions, ATS heading shown, reorder, add, remove, must-have warning) and Style (theme, fonts, size, spacing, accent with live contrast); preview views Designed, Print simplified, ATS and Phone through a dev-only route; selecting or hovering a section highlights it in the preview (dev-only script, never in builds).
  - **Checks**: each file is compared with the page it came from; two-column pages are checked in order within each column (a PDF writes each page's side column after its main column); a comparison against an empty page is an error.
- **Found in testing and fixed**: after the template change the checker found no content (its lookup expected the old `class="cv"`) and reported every file as passing with 0/0 blocks; fixed, and an empty comparison now fails. The editor skipped re-sending a highlight it believed was showing; it now re-sends on every focus or hover.
- **Result**: phase 1's done-when holds: both variants render in the two-column theme with Doc-style labels; ATS PDFs and .docx pass 78/78 blocks, designed PDFs 81/81 (per column); OpenResume reads the ATS PDFs as before (name, contact, all 9 roles with titles, both degrees, skills; Anomalie still merges into Modern Health through its page-joining quirk).

---

## D-072 · Two layouts only: one column or two columns
- **Date**: 2026-11-27 · **Source**: Stated · **Status**: Accepted
- **Refines**: D-070.
- **Decision**: Designed outputs offer exactly two layouts, one column and two columns; no more are planned, since others would be non-standard for a resume. Variety comes from the style options (fonts, size, spacing, accent). The layouts are named for what they are in the editor ("One column", "Two columns"; previously "Portfolio" and "Columns"); their ids in the data are unchanged.
- **Also**: in two-column mode, Sections & labels shows the main column's sections stacked above the side column's, each list reorderable on its own (side by side doesn't fit the editor). A section's column is set by its type (D-068). Reordering within a column swaps it with the nearest section in that column, so the one-column order used by the ATS and print-simplified versions otherwise stays put; the editor shows that order below the lists.

---

## D-073 · ATS contact details: one labeled line each, plain text
- **Date**: 2026-11-30 · **Source**: Defaulted (fix for an Ashby report) · **Status**: Proposed
- **Refines**: D-054.
- **Decision**: In ATS outputs (ATS PDF and .docx), each contact detail is its own line with a label ("Phone: …", "Email: …", "LinkedIn: …", "Portfolio: …"; location unlabeled) and is plain text, with no link annotations. Designed outputs keep the single line with separators and clickable links.
- **Why**: Ashby consistently read the email as "oru.design@gmail.com". pdf.js and the .docx both hold the full address, so the cause is in how Ashby rebuilds text, and it can't be tested here. The old line put the email about 2pt after a "|" separator (an extractor rebuilding text from glyph positions can attach the "b" to the separator token) and wrapped it in a `mailto:` link annotation (a parser reading annotations can mishandle the prefix). One labeled line per detail removes both risks, and labels are a cue parsers look for.
- **Verified**: ATS PDF and .docx show "Email: boru.design@gmail.com" on its own line; no link annotations in the ATS PDF; OpenResume reads name, email, exact phone, location and LinkedIn, and now all 10 roles separately (the taller header moved a page break off Anomalie, where OpenResume's page-joining quirk had merged it into Modern Health). All export checks pass. Not yet re-tested in Ashby.

---

## D-074 · Open source: MIT licence, contributor setup, sample by default
- **Date**: 2026-12-01 · **Source**: Stated (Brian approved step 1 of the open-source plan) + Defaulted (mechanics) · **Status**: Accepted (licence and scope), Proposed (mechanics)
- **Refines**: D-018 (public code, private data).
- **Decision**:
  - **Licence**: MIT, as the plain standard text in `LICENSE` so GitHub recognizes it. The bundled Archivo fonts keep the SIL Open Font License and npm fonts their own, stated in the README.
  - **Docs for others**: the README now leads with a quick start and how to use your own resume folder; `CONTRIBUTING.md` covers setup, the checks to run, and the project's rules (no real resume data in the repo, no JavaScript in published pages, changelog and decision log for every change).
  - **Sample by default**: data comes from `--data`, then `$CVCRAFT_DATA`, then `../cvcraft-data`, then `sample-data/` (one resolver, `resolveDataDir` in `src/lib/paths.mjs`, used by `pnpm dev`, validate, export and check). The sample fallback prints a notice. An explicit folder that doesn't exist is still an error, never replaced by the sample.
  - **Publish guard**: `publish-site` refuses to publish when the data would be the sample, so a missing data folder can't replace the live resumes.
  - **CI**: GitHub Actions validates and exports the sample on every push to `main` and every pull request; the export's output checks run there with Chrome on Linux. Chrome is now also found in the usual Linux locations without `CHROME_PATH`.
- **Why**: Before this, a fresh clone failed at `pnpm dev` (no `../cvcraft-data`), there was no licence (so nobody could legally reuse the code), and contributors had no way to check their changes. MIT is the simplest permissive licence and suits a portfolio project; AGPL was the alternative if a closed hosted copy were a concern.
- **Privacy check before opening up**: the pushed history (2 commits) and the working tree hold no phone number, private contact file or library data; `.gitignore` already blocks `data/`, `*.private.json` and `send/`. Brian's email appears in the commit author line and in notes on the Ashby fix (D-073); it is already on the public resume pages. Employer names and parser tests in the docs were public by design (D-018).
- **Not done here**: committing and pushing (manual, D-058); the browser app (D-075).

---

## D-075 · Next: a browser app on the root page
- **Date**: 2026-12-01 · **Source**: Defaulted · **Status**: Proposed; to start after the 2026-12-08 application
- **Refines**: D-064 (others could use it sooner, with no server or accounts); D-057 (root page); D-058 point 4 (public demo).
- **Decision**: `/cvcraft/` becomes a static app anyone can use; Brian's resumes keep their URLs.
  - **Upload**: CVCraft JSON and JSON Resume first (D-009 makes the mapping mostly renames). .docx and PDF later: text extracted in the browser (mammoth, pdf.js), then sorted into sections by the user on a review screen. AI import (D-065) needs a server or the user's own key, so it stays out of the static app.
  - **Saving**: autosave to IndexedDB (also holds save points, D-066, and the uploaded original), plus download and re-open of a `.cvcraft.json` file as the durable copy. Ask the browser for persistent storage, and prompt for a download, since Safari deletes a site's storage after 7 days without a visit. Sync (Gist, Drive) deferred: it needs sign-in, which is awkward without a server.
  - **Build**: templates become React components that Astro renders to static HTML for published pages (still no JavaScript) and the app renders live; the resume build becomes a pure function with no file access; a browser backend joins the file backend behind the storage interface (D-012). PDFs come from the browser's print dialog (closest to today's output in Chrome); .docx is generated in the browser.
- **Why**: A static site keeps the cost at zero and the data on the user's device. The order (formats with a known structure first, file save before sync) delivers the smallest useful version first.
