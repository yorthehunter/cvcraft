# CVCraft

Write your resume once; get a designed version for people (web, mobile, print, PDF) and an ATS version for machines (PDF, .docx) from the same content, with role-specific variants that pick from one shared library.

Status: live at https://yorthehunter.github.io/cvcraft/ (pilot look). Phase 1 of the product spec (designed vs ATS split, two-column layout) is built locally and not yet published. CVCraft runs on your own machine today; a version that runs in the browser is planned.

Examples: [Design Leadership](https://yorthehunter.github.io/cvcraft/design-leadership/), [Design Systems](https://yorthehunter.github.io/cvcraft/design-systems/).

## Quick start

You need Node 22 (see `.nvmrc`), pnpm, and Google Chrome for PDFs.

```bash
git clone https://github.com/yorthehunter/cvcraft.git
cd cvcraft
nvm use                  # or any Node 20+
corepack enable          # provides the pnpm version in package.json
pnpm install
pnpm dev                 # http://localhost:4321/cvcraft/
```

With no data folder set up, CVCraft uses the fictional sample resume in `sample-data/` (Jordan Sample) and says so in the terminal. Open the editor at http://localhost:4321/cvcraft/editor/.

## Use your own resume

Your resume is a folder of JSON files, kept outside this repo:

```
my-resume/
  library.json             everything you might say: profile, summaries, roles, bullets, education, skills, tools…
  variants/<id>.json       one per version: which items it picks, in what order, any rewording, layout and style
  contact.private.json     optional: details that go only in files you send (phone), never on the web
```

1. Copy `sample-data/` to a folder outside the repo (by default CVCraft looks for `../cvcraft-data`).
2. Point CVCraft at it, if it's somewhere else: `export CVCRAFT_DATA=/path/to/my-resume`.
3. Run `pnpm dev` and edit in the editor, or edit the JSON directly; `pnpm validate` checks it against `schemas/`.

Keep that folder in a private repo if you want history. Never commit real resume data to this repo: `.gitignore` blocks `data/` and `*.private.json`, but not a copied `library.json`.

## Commands

```bash
pnpm dev                 # pages + editor, reloads when data changes
pnpm validate            # schema and cross-file checks on your data
pnpm export              # validate → public build (dist/: pages + PDF + .docx) → send files (send/) → check
pnpm check               # re-run the output checks on what's already built
pnpm dev:sample          # dev, validate and export also have :sample versions that always use sample-data/
pnpm run publish-site    # export + checks, then publish dist/ to the gh-pages branch (never the sample)
node scripts/openresume-parse.mjs --parser <open-resume checkout> dist/*/*.pdf   # third-party parser test
```

Data comes from, in order: a `--data <folder>` argument, `$CVCRAFT_DATA`, `../cvcraft-data`, then `sample-data/`. PDFs need Google Chrome or Chromium; set `CHROME_PATH` if it isn't in the usual macOS or Linux location.

The editor, its API (`/__cvcraft/api/`) and the send preview (`/cvcraft/preview-send/<variant>/`) exist only in `pnpm dev`. Published pages ship no JavaScript.

## Outputs per version

| Page | Profile | Files |
|---|---|---|
| `/<variant>/` | designed: layout, display labels | `<name>-resume-<variant>.pdf` |
| `/<variant>/ats/` | ATS: fixed layout, standard headings | `<name>-resume-<variant>-ats.pdf`, `<name>-resume-<variant>.docx` |
| `/<variant>/print/` | print simplified: the design in one column | — |

`dist/` is deployable: no private fields, checked on every export. `send/<variant>/` holds the same files with private fields (phone) for sending directly; it is git-ignored and never published.

## Layout

```
schemas/       JSON Schemas: library, variant, private contact details
core/          shared modules: sections, themes, storage, validate, pdf, export, checks, dev API (editor)
scripts/       validate, export, check-outputs, openresume-parse, publish-site, migrate-v2
src/           Astro renderer (lib, layouts, pages), the editor (editor/), dev-only pages (dev-pages/)
templates/     single-column/: Resume.astro, Section.astro, resume.css, docx.ts, tokens.json, themes/
sample-data/   a fictional resume, for demos and tests
docs/          product spec, decision log, parse tests
```

## Docs

- [Product spec](docs/product-spec.md): the fuller tool: designed + ATS versions from one source, journey, section model, outputs, styles, versions, roadmap
- [Decision log](docs/decision-log.md): every choice and why
- [Changelog](CHANGELOG.md): what changed and when
- [Parse tests](docs/parse-tests.md): how the PDFs read to a third-party parser, before and after fixes
- [Pilot brief](docs/pilot-brief.md) and [M2 editor scope](docs/m2-editor-scope.md): the original pilot

## Contributing

Issues and pull requests are welcome; see [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence

[MIT](LICENSE). The bundled Archivo fonts in `templates/single-column/fonts/` are under the SIL Open Font License 1.1 ([OFL.txt](templates/single-column/fonts/OFL.txt)); fonts installed from npm (`@fontsource/*`) keep their own licences.
