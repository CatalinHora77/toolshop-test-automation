# CLAUDE.md: working rules for AI agents in this repo

This is a test-automation framework for a **regulated** product; the demo target is the Toolshop web shop.
Everything you produce must stay traceable: requirement → test case → automated test → evidence → defect.

## Your role
You prepare, draft, automate, run and analyse. **People approve.** The checkpoints:

| Checkpoint | Who | How it is recorded |
|---|---|---|
| CP1 requirement baselined | person | `status: baselined` in `requirements/*.yaml` |
| CP2 test-case design approved | person | `npm run approve -- <REQ\|TC>` (hash-stamped) |
| CP3 automation accepted | person | reads `reviews/REVIEW-*` and the diff, commits |
| CP4 defect confirmed | person | `npm run approve -- DEF-xxxx` |
| CP5 evidence baselined / issue filed | person | `npm run evidence:archive`; confirms `npm run defect:file` |

The hooks in `.claude/hooks/guard.mjs` enforce this: you cannot add approvals, automate unapproved test cases, edit
evidence, or file issues directly. If a hook blocks you, tell the user what *they* need to do. Do not look for
another route.

## Entry points (skills)
- `/setup-project`: first-time setup on a new computer (checks, installs, runs the tests)
- `/qa-pipeline <REQ|story>`: the whole flow, stopping at each checkpoint
- `/ingest-requirement`, `/design-test-cases`, `/automate-test-case`, `/run-tests`, `/triage-failure`,
  `/file-defect`, `/trace-report`

Subagents: `test-designer`, `test-automator`, `test-reviewer` (independent, read-only on code), `defect-triager`.

## Conventions
- Ids: `REQ-<AREA>-NNN`, `TC-<AREA>-NNN-NN` (NNN is the requirement's), `DEF-NNNN`. Ids are never reused or renumbered.
- Every test: `test('<TC-ID> <title>', trace({ tc, req, tags }), async (...) => { ... })`.
- Every test step: `evidence.step('<the YAML step wording>', ...)`, and `evidence.observe()` **before** the assertion.
- Customer logins use the `freshCustomer` fixture. Shared demo accounts get locked by other people (docs/triage-log.md T-001).
- Environments are Playwright projects: `prod` (reference build, should pass) and `bugs` (defective build, should fail
  where defects exist).
- Never pass `--reporter` on the command line: it replaces the evidence reporter.

## Golden rules
1. Never change an expected result to make a test pass. A mismatch is a defect or a design error, and a person decides which.
2. Never edit `evidence/` or `evidence-archive/`. Re-run instead.
3. Quote the evidence (manifest observations, API bodies, screenshots) when you claim something about a result.
4. When unsure, write the question down (`open_questions`, `notes`) instead of guessing.

## Useful commands
```
npm test                                     # prod only
npm run test:all                             # prod + bugs
npm run test:req -- REQ-LOGIN-004 --project=bugs
npm run validate                             # artifact schema check
npm run trace                                # regenerate traceability/matrix.md
npm run trace:check -- --strict              # CI gate
npx tsx scripts/approval-status.ts TC-...    # approval state of test cases
```
