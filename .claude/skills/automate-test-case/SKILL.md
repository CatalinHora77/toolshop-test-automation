---
name: automate-test-case
description: Write Playwright + TypeScript automation for APPROVED test cases, following the framework's trace() and evidence.step() conventions, then prove it on the reference environment and hand it to the independent reviewer. Use after a person has approved test cases.
argument-hint: <REQ-ID | TC-ID ...>
---

# Automate approved test cases

Input: `$ARGUMENTS`

Hand the writing to the **`test-automator` subagent**. Then run the review (step 6) yourself with the
**`test-reviewer` subagent**. The reviewer is never the automator.

## 1. Gate
Run `npx tsx scripts/approval-status.ts <TC ids>`. Every id must be `approved`. If any is `draft`, `stale` or
`rejected`, stop and tell the person. (The `G-SCRIPT` hook would block the write anyway.)

## 2. Where the code goes
- UI behaviour: `tests/ui/<area>/<topic>.spec.ts`. API behaviour: `tests/api/<area>/<topic>-api.spec.ts`.
- New page interactions go into page objects in `src/pages/`, exposed through the `ui` fixture in
  `src/fixtures/index.ts`. No raw selectors in specs; prefer `data-test` attributes.
- New endpoints go into `src/api/toolshop-api.ts`; every call is recorded as evidence automatically.

## 3. The shape of every test
```ts
test(
  'TC-LOGIN-004-01 <title exactly as in the YAML>',
  trace({ tc: 'TC-LOGIN-004-01', req: 'REQ-LOGIN-004', tags: ['@api'] }),
  async ({ api, evidence, freshCustomer }) => {
    await evidence.step('<the step action, worded as in the YAML>', async () => {
      const res = await api.login(/* ... */);
      evidence.observe(`status=${res.status}`); // record what you SAW, before asserting
      expect(res.status).toBe(423);             // assert the YAML's expected result, exactly
    });
  },
);
```
Rules:
- **One `evidence.step` per YAML step**, with the same wording, so a reviewer can lay the evidence beside the design.
- **Observe before you assert.** A failed step must still show what was actually there.
- **Assert the expected result exactly** as written: same text, same status code. No looser matchers unless the YAML
  says so.
- **Test data:** `freshCustomer` for anything that logs in as a customer. Never a shared account for negative or
  destructive cases.
- No `waitForTimeout`, no retries, no `test.skip` or `test.fail` to make a run green.

## 4. Prove it on the reference build
`npm run test:req -- <TC ids> --project=prod`. It must pass on `prod`.
- If it fails because of the **test** (selector, timing, data), fix the test.
- If it fails because **the app does something other than the expected result**, do NOT change the expectation.
  Stop and report: either the app has a defect (`/triage-failure`) or the test case is wrong (back to CP2).

## 5. Run it on `bugs` too
`npm run test:req -- <TC ids> --project=bugs`. Failures here are expected. They are input for triage, not something
to fix.

## 6. Independent review
Start the `test-reviewer` subagent with the TC ids and the spec paths. Do **not** give it your opinion of the code.
It writes `reviews/REVIEW-<REQ>-<yyyy-mm-dd>.md`. Fix every "must fix" finding, then ask it to check again.

## 7. Hand-off (checkpoint CP3)
Report the files changed, the `prod` result, the `bugs` result and the review verdict, then:
> Please read the review and `git diff`, and commit if you agree.

Then stop.
