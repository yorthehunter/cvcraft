# Contributing to CVCraft

Thanks for helping. CVCraft is a small project with one maintainer, so a short issue before a large change saves both of us time.

## Set up

```bash
nvm use                  # Node 22, from .nvmrc (Node 20+ works)
corepack enable          # the pnpm version pinned in package.json
pnpm install
pnpm dev                 # uses the fictional sample unless you've set up your own data
```

PDF export and the output checks need Google Chrome or Chromium. Set `CHROME_PATH` if it isn't in the usual macOS or Linux location.

## Before you open a pull request

```bash
pnpm validate:sample     # the sample still passes the schemas and cross-file checks
pnpm export:sample       # builds every output and runs the output checks (needs Chrome)
```

GitHub Actions runs both on every pull request.

If you change a template, a schema or the export, say in the pull request what you checked: which pages, which views (web, phone, print), and whether the ATS outputs still pass. The output checks compare the text of every PDF and .docx with the page, so a failing check usually means a parser would misread the result.

## Rules

- **No real resume data in this repo.** Use or extend `sample-data/` (the fictional Jordan Sample) for examples and tests. Real data belongs in a separate folder or private repo (`CVCRAFT_DATA` or `../cvcraft-data`).
- **Published pages ship no JavaScript.** The editor and its API exist only in `pnpm dev`.
- **ATS outputs are parser-tested.** Changes to the ATS layout need a reason in the decision log; see [docs/parse-tests.md](docs/parse-tests.md) for what has broken parsers before.
- **Keep the records.** Every change gets a [CHANGELOG.md](CHANGELOG.md) entry under Unreleased. A change that makes a choice (behaviour, format, layout, dependency) also gets a [decision log](docs/decision-log.md) entry: the next free D-number, status "proposed", with the reasoning. Decisions are never deleted, only replaced by a newer entry.

## Licence

By contributing, you agree that your contributions are licensed under the [MIT licence](LICENSE).
