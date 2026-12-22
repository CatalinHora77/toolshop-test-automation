---
id: DEF-XXXX                      # the next free number in defects/
title: <one line: what is wrong, and where>
status: draft                     # draft -> confirmed (by a person: npm run approve) -> filed -> fixed -> closed | rejected
severity: high                    # critical | high | medium | low (see docs/ai-workflow.md, "Severity scale")
found_by:
  test_case: TC-XXX-NNN-NN        # the test case whose run revealed the defect
  requirement: REQ-XXX-NNN        # the requirement that is not met
  test: tests/<path>.spec.ts › <full test title>
  environment: bugs               # Playwright project / target
  run: run-<timestamp>            # the run the evidence below belongs to
  evidence: evidence-archive/<run>/<project>/<test folder>/
also_seen_in: []                  # other test cases that fail for the same root cause
drafted_by: ai/claude (triage-failure skill)
github_issue: null                # written by npm run defect:file
---

## Summary
<two or three sentences: what the user experiences, and why it matters>

## Requirement (expected)
<REQ id and acceptance criterion, quoted from requirements/*.yaml>

## Actual (observed, from the evidence and not from memory)
<what the manifest observations, screenshots or API exchanges show>

## Steps to reproduce
1. ...

## Evidence
| Step | File | What it shows |
|---|---|---|

## Triage notes
- Classification: product defect | test defect | environment | flaky
- Reproduced: <how many runs, which run ids>
- Not caused by test data: <why we are sure>
- Same test on the reference build (prod): <pass/fail>
