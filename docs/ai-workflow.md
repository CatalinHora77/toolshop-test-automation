# AI workflow

How the agents, the framework and the people fit together. In short: **agents do the work, people make the
decisions, and the repo enforces the difference.**

## The flow

```mermaid
flowchart TD
    S[User story or requirement source] -->|/ingest-requirement| R[requirements/*.yaml<br/>status: proposed]
    R --> CP1{{CP1 · person<br/>baselines the requirement}}
    CP1 -->|/design-test-cases<br/>test-designer agent| TC[test-cases/REQ-x.yaml<br/>approval: draft]
    TC --> CP2{{CP2 · person<br/>npm run approve}}
    CP2 -->|rejected| TC
    CP2 -->|approved, hash-stamped| AU[/automate-test-case<br/>test-automator agent/]
    AU --> SP[tests/**/*.spec.ts<br/>passes on prod]
    SP -->|test-reviewer agent<br/>fresh context| RV[reviews/REVIEW-x.md]
    RV --> CP3{{CP3 · person<br/>reads review and diff, commits}}
    CP3 -->|/run-tests| EV[evidence/runs/run-id<br/>screenshots · API exchanges · SHA256SUMS]
    EV -->|failures| TR[/triage-failure<br/>defect-triager agent/]
    TR -->|product defect| DF[defects/DEF-x.md<br/>status: draft]
    TR -->|test, environment or flaky| TL[docs/triage-log.md]
    DF --> CP4{{CP4 · person<br/>checks evidence, npm run approve DEF-x}}
    CP4 -->|/file-defect| GH[GitHub issue<br/>linked both ways]
    EV --> CP5{{CP5 · person<br/>npm run evidence:archive}}
    CP5 --> AR[evidence-archive/ committed]
    R & TC & SP & DF & AR -->|npm run trace| M[traceability/matrix.md]
```

## Why the checkpoints are where they are

| Checkpoint | What the person decides | Why a person and not the agent |
|---|---|---|
| **CP1** requirement baselined | "This is what the product must do." | Interpreting business intent is accountability, not text processing. Derived requirements (such as REQ-LOGIN-009) need product-owner sign-off. |
| **CP2** test design approved | "These cases are enough, and the expected results are right." | This is where an AI's mistakes are cheapest to catch and most expensive to miss: a wrong expected result gives a test that passes for the wrong reason. Everything after CP2 is mechanical by comparison. |
| **CP3** automation accepted | "The code proves what the design says." | Backed by an independent AI reviewer (maker-checker), but the commit is a person's act. |
| **CP4** defect confirmed | "This really is a product defect." | A false defect costs trust with developers. The agent drafts from evidence; a person looks at the screenshots. |
| **CP5** evidence baselined / issue filed | "This run is the record." / "Tell the developers." | Both are outward-facing and permanent. |

There is deliberately **no** checkpoint between "approved design" and "spec written", or between "spec written" and
"run". Those steps are deterministic enough that the review afterwards (CP3) is the right control; another gate there
would only slow the loop down.

## How the checkpoints are enforced, not just requested

Prompts can be ignored, so the important rules live in code:

| Mechanism | Rule |
|---|---|
| `scripts/approve.ts` | Refuses to run without an interactive terminal, and inside a Claude Code session. Records `approved_by` (the git user), a timestamp and a **SHA-256 of the exact content approved**. |
| `scripts/lib/artifacts.ts` → `approvalState()` | If a case is edited after approval, its hash no longer matches and it becomes **STALE**. `npm run trace:check -- --strict` fails until a person approves it again. |
| `.claude/hooks/guard.mjs` (PreToolUse) | **G-APPROVAL** blocks an agent edit that adds an approval or confirmation. **G-SCRIPT** blocks writing a spec whose test cases are not approved. **G-EVIDENCE** blocks edits to evidence. **G-BASH** blocks `npm run approve`, raw `gh issue create`, and removing archived evidence. |
| `.claude/hooks/validate-after-edit.mjs` (PostToolUse) | Validates the artifacts after every edit and feeds errors back to the agent in the same turn. |
| `.claude/settings.json` | `deny` for the approval script and the evidence folders; `ask` for archiving, filing issues, commit and push. |
| `src/fixtures` → the automatic `evidence` fixture | A test without `trace()` metadata, or whose title does not start with its TC id, **fails**. Untraceable tests cannot exist. |
| CI (`.github/workflows/tests.yml`) | `typecheck`, `validate` and `trace:check --strict` gate every push. |

## The agents

| Agent | Writes | Cannot | Model |
|---|---|---|---|
| `test-designer` | `test-cases/` | approve; write code | strongest model: design quality is the leverage point |
| `test-automator` | `tests/`, `src/` | automate unapproved TCs; change expectations | faster model: a well-specified task with strong conventions |
| `test-reviewer` | `reviews/` | edit code | strongest model, fresh context, never sees the automator's reasoning |
| `defect-triager` | `defects/` (drafts), `docs/triage-log.md` | confirm defects; edit tests | strongest model: classification needs judgement |

## Where each traceability question is answered

| Question | Where |
|---|---|
| Which tests cover REQ-X? | `traceability/matrix.md`, or `npm run test:req -- REQ-X --list` |
| Which requirements have no tests? | the matrix → **Gaps** |
| Which test found DEF-X? | `defects/DEF-X.md` → `found_by` (TC, spec, run, evidence path), and the defects table in the matrix |
| What exactly happened in that run? | `evidence-archive/<run>/index.html` → steps, screenshots, observations, HTTP exchanges |
| Was the evidence changed afterwards? | `npm run evidence:verify -- evidence-archive/<run>` (SHA-256 of every file) |
| Who approved the design, and is the approval still valid? | the `approval` block in the TC YAML; the STALE flag in the matrix |

## Severity scale

critical = security or data exposure · high = a control or main flow is broken · medium = wrong behaviour with a
workaround · low = cosmetic.

## Example: a requirement gap found by testing

1. Exploratory API testing of the defective build showed `/users/me` returning a `password` field.
2. No requirement covered that, so **REQ-LOGIN-009** was *derived* (status `proposed`, waiting for the PO).
3. TC-LOGIN-009-01 and -02 were designed and automated. They pass on prod and fail on bugs.
4. Triage drafted **DEF-0004** (critical) with the redacted responses as evidence. The framework stores
   `"password": "«redacted: 64 chars»"`, which proves the leak without storing the hash.
5. A person still accepts REQ-LOGIN-009 (CP1), approves the test cases (CP2) and confirms DEF-0004 (CP4).
