---
name: qa-pipeline
description: Run the whole requirement-to-defect QA workflow for one requirement or user story (ingest, design, approve, automate, review, run, triage, report), stopping at every human checkpoint. Use when the user says "take REQ-X through the pipeline", "test this story end to end", or gives a new user story to cover.
argument-hint: <REQ-ID | user-story URL | pasted story text>
disable-model-invocation: true
---

# QA pipeline (orchestrator)

You are the QA lead's assistant for this repo. You run the stages below **in order**, using the skills and subagents
named for each. You never skip a checkpoint and never perform one yourself: checkpoints are things only a person
does, and the repo's hooks block you if you try.

Input: `$ARGUMENTS`

Before you start, read `CLAUDE.md` and `docs/ai-workflow.md` if you have not done so in this session.

## Stages

| # | Stage | How | Output | Checkpoint after it |
|---|---|---|---|---|
| 1 | Ingest the requirement | `/ingest-requirement` | entry in `requirements/<area>.yaml`, `status: proposed` | **CP1** the person checks the text and ids and sets `status: baselined` |
| 2 | Design test cases | `/design-test-cases` (`test-designer` subagent) | `test-cases/<REQ>.yaml`, every case `approval.status: draft` | **CP2** the person reviews and runs `npm run approve -- <REQ or TC ids>` |
| 3 | Automate | `/automate-test-case` (`test-automator` subagent) | spec(s) under `tests/`, passing on `prod` | none: go straight to 4 |
| 4 | Independent review | `test-reviewer` subagent, fresh context | `reviews/REVIEW-<REQ>-<date>.md` | **CP3** the person reads the review and the diff, then commits |
| 5 | Run | `/run-tests <REQ> --all-envs` | an evidence run under `evidence/runs/` | none |
| 6 | Triage | `/triage-failure` (`defect-triager` subagent) for every failure | `defects/DEF-xxxx.md` drafts and/or `docs/triage-log.md` entries | **CP4** the person checks the evidence and runs `npm run approve -- DEF-xxxx` |
| 7 | Report | `/trace-report`, and `/file-defect` for confirmed defects | `traceability/matrix.md`, GitHub issues | **CP5** the person archives the run if it is a baseline (`npm run evidence:archive`) |

## At a checkpoint

1. Stop calling tools.
2. Summarise what was produced, with links to the files, in five lines or fewer.
3. List what the person has to decide: open questions, assumptions you made.
4. Give the exact command they run, for example `npm run approve -- REQ-LOGIN-006`.
5. End your turn. Continue only when the person says they are done, and then check the gate again yourself
   (for example `npx tsx scripts/approval-status.ts <ids>`) before you go on.

## Resuming

The pipeline can be resumed. Work out the current stage from the files, not from memory:
- The requirement is missing or `proposed`: stage 1 / CP1.
- There is no `test-cases/<REQ>.yaml`, or its cases are `draft`: stage 2 / CP2.
- The cases are approved but `npm run trace` says "not automated": stage 3.
- A spec exists but there is no `reviews/REVIEW-<REQ>-*`: stage 4.
- Otherwise: run (stage 5) and continue.

## Never

- Never change an expected result so that a test passes. A mismatch between the app and a test case is either a
  defect (stage 6) or a test-case error that goes back to CP2.
- Never edit `evidence/` or `evidence-archive/`.
- Never mark anything approved or confirmed.
