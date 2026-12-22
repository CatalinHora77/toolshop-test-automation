# Framework guide

## Layout

```
requirements/           requirement baseline per area (YAML): the source of all ids
test-cases/             one YAML per requirement: the designed cases, the coverage map, approval blocks
tests/
  ui/<area>/            UI specs (page objects through the `ui` fixture)
  api/<area>/           API specs (the `api` fixture; every call is recorded)
src/
  config/               environments (prod / bugs), run id, git revision
  fixtures/             test + trace(): evidence (automatic), ui, api, freshCustomer, target
  evidence/             evidence recorder, redaction, manifest types
  reporting/            evidence reporter: run.json, summary.md, index.html, SHA256SUMS
  pages/                page objects (data-test selectors)
  api/                  ToolshopApi client (adapts to each environment's payload shape)
  data/                 test-data factories
  trace/                id formats; trace metadata → tags and annotations
scripts/                trace matrix, validator, approve (people only), defect filing, evidence archive and verify
defects/                DEF-NNNN.md (the front matter holds the trace links)
evidence/               local runs (not in git)
evidence-archive/       committed runs: baselines, and every run a defect points at
traceability/matrix.md  generated
reviews/                independent review records
.claude/                skills, subagents, hooks, settings: the AI workflow
```

## What a test run leaves behind

```
evidence/runs/run-2026-12-22T17-36-38-445Z/
  run.json              every test: REQ, TC, environment, status, evidence folder
  summary.md            the same, as a table
  index.html            open this: every step with its screenshot, observations, errors and API files
  SHA256SUMS            the hash of every file in the run
  bugs/TC-LOGIN-004-04-Locked-account-me-ef9b78/
    manifest.json       TC, REQ, environment URLs, browser, app build, git revision, steps with timestamps and hashes
    01.01-POST-usersregister-201.json    request and response, secrets redacted
    02-Open-the-login-page.png           full-page screenshot after the step
    ...
    trace.zip           Playwright trace (failed tests only)
```

A reviewer can confirm a result from this folder alone: what was done (step titles that match the approved design),
what was seen (screenshots, URL, observations, HTTP bodies), on what (environment, app build, browser, code revision),
and that nothing was changed afterwards (hashes).

## Adding a new area (for example the cart)

1. `/ingest-requirement <story url>` → `requirements/cart.yaml` (REQ-CART-001, ...)
2. `/design-test-cases REQ-CART-001` → `test-cases/REQ-CART-001.yaml` → a person approves it
3. Add page objects (`src/pages/cart-page.ts`) and register them in the `ui` fixture
4. `/automate-test-case REQ-CART-001` → `tests/ui/cart/*.spec.ts`
5. Nothing else to wire up: the trace matrix, the evidence and CI pick the new area up automatically.

## Adding an environment

Add it to `src/config/environments.ts`, and add a project for it in `playwright.config.ts`. Results and evidence are
kept per project automatically, and the matrix gets a new column.

## Design decisions worth knowing

- **API and UI tests in one runner.** API tests are cheaper and less flaky, so server-side rules (the lockout) are
  checked at API level, and the user-visible part once through the UI.
- **No retries.** A retry that passes hides a result. Flaky tests are triaged, not absorbed.
- **The test inventory comes from Playwright (`--list`), not from a grep.** The matrix shows what would really run.
- **Hash-stamped approvals.** An approval covers specific content; any later edit makes it stale.
- **Redaction keeps the shape.** Secrets are replaced by `«redacted: N chars»`, so evidence can show a leak without
  becoming one.
