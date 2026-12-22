---
name: triage-failure
description: Classify every failed test in an evidence run as product defect, test defect, environment/test-data problem, or flaky, using only the recorded evidence, and draft defect reports (DEF-xxxx) for product defects. Use after a run with failures.
argument-hint: "[run-id] (default: evidence/latest.json)"
---

# Triage failures

Input: `$ARGUMENTS`

Hand the per-failure analysis to the **`defect-triager` subagent**: one call for the whole run, or one per
root-cause group if there are many. Check its conclusions before anything is written.

## 1. Collect
- The run folder: `evidence/runs/<run>/`, or `evidence-archive/<run>/` if it is archived.
- For each failed test: read `manifest.json` (steps, observations, errors), look at the screenshot of the failed
  step **and** of the step before it, and read the `NN.MM-*.json` HTTP exchanges.

## 2. Classify, and write the reasoning down

| Class | Typical signs | Action |
|---|---|---|
| **Product defect** | Passes on `prod` in the same run; the observation contradicts an AC; reproducible | Draft `defects/DEF-xxxx.md` |
| **Test defect** | Selector or timing problem; the test asserts something the TC does not say; fails on `prod` although the app is visibly right | A fix proposal for the automator; an entry in `docs/triage-log.md` |
| **Environment / test data** | 5xx, timeouts, a shared account in a bad state (e.g. locked), a failed `Precondition:` step | An entry in `docs/triage-log.md`; fix the data strategy |
| **Flaky** | Passes on a single re-run with no change | Log it; never "fix" it with retries |

Before you call anything a product defect, check:
1. Did the **same TC pass on `prod`** in the same run? If prod failed too, suspect the test or the environment first.
2. Did a **precondition step** fail? Then it is test data or environment, not the requirement.
3. Re-run that test **once** on the failing environment (`npm run test:req -- <TC> --project=<env>`) and record the
   new run id. The same result means it reproduces.

## 3. Group by root cause
Several TCs failing for one reason make **one** defect: `found_by.test_case` is the most direct one, and the others go
in `also_seen_in`. Look at the existing `defects/` first. If the failure is already known, add the TC to that defect's
`also_seen_in` instead of creating a duplicate.

## 4. Draft the defect
Copy `templates/defect.md` to `defects/DEF-<next number>.md` and fill every field from the evidence:
- `found_by.*` points to the exact run and evidence folder. Use the `evidence-archive/` path; if the run is not
  archived yet, say in your reply that a person needs to run `npm run evidence:archive -- <run>` at CP5.
- "Actual" quotes the manifest observations and API bodies. Never describe from memory.
- `severity`: critical (security or data exposure), high (a control or main flow broken), medium (wrong behaviour
  with a workaround), low (cosmetic).
- `status: draft`. Always; the hook blocks anything else.

Run `npm run validate` and `npm run trace`.

## 5. Hand-off (checkpoint CP4)
A table `DEF | title | severity | found by | also seen in | evidence`, plus the findings that are not defects. Then:
> Please check each defect against its evidence (open the run's `index.html`). To confirm: `npm run approve -- DEF-xxxx`.
> To reject: `npm run approve -- DEF-xxxx --reject "reason"`.

Then stop.
