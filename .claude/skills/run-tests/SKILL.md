---
name: run-tests
description: Run tests by requirement or test-case ID on one or both environments and summarise the result with links to the evidence. Use for "run the login tests", "run REQ-LOGIN-004 on bugs", or "what is the status of X".
argument-hint: <REQ-ID | TC-ID ... | all> [--project=prod|bugs] [--all-envs]
---

# Run tests

Input: `$ARGUMENTS`

1. Build the command:
   - `all`: `npm run test:all` (both environments) or `npm test` (prod only).
   - ids: `npm run test:req -- <ids> [--project=...]`. Without `--project`, both environments run.
2. Run it. Never add `--reporter`: it replaces the evidence reporter, and the run would leave no evidence.
3. Read `evidence/latest.json`, then that run's `summary.md` and `run.json`.
4. Reply with:
   - the run id, and pass/fail per environment;
   - a table of failures, `TC | env | failed step | observed`, where "observed" comes from the manifest's
     `observations`;
   - a link to `evidence/runs/<run>/index.html`.
5. If anything failed, offer `/triage-failure <run-id>`. Do not diagnose here: triage has its own procedure.
6. Never re-run a failing test "to see if it passes" without saying so. A pass on a second try is a flakiness
   signal, recorded in triage, not a fix.
