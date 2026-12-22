# Triage log

Failures that were **not** product defects. They are kept because "why did this go red, and why is it not a bug" is
part of the record too. Format: id · class · what was seen · root cause · action.

T-001 to T-006 were found while the first version of this framework was being built against the public demo shop.
Their fixes are built into this repo from the start, and the code refers to them by id.

---

### T-001 · environment / test data
**Seen:** the customer-login test failed on **prod**. The screenshot showed the shared demo account
`customer@practicesoftwaretesting.com` with *"Account locked, too many failed attempts. Please contact the administrator."*

**Root cause:** the seeded demo customer is shared by everyone on the internet. Our negative tests plus other people's
attempts pushed it past REQ-LOGIN-004's threshold. The application behaved **correctly**: that is the lockout working
as specified.

**Action:** every customer-side test registers its own user (the `freshCustomer` fixture). The seeded customer is not
in `src/data/users.ts`, so it cannot be used by accident. Only the admin account is shared, because admins are never
locked (REQ-LOGIN-005). The risk is recorded in `test-cases/REQ-LOGIN-003.yaml`.

### T-002 · test data
**Seen:** on **bugs**, every lockout test failed in its *precondition* step: `POST /users/register` returned 422
`"The last name field format is invalid."`.

**Root cause:** generated last names contained digits (`Auto12387`). The defective build validates names more
strictly than prod. A failed precondition says nothing about the requirement under test.

**Action:** `makeUser()` generates letters-only names. The `freshCustomer` step is titled "Precondition:" and its
assertion message says "test-data setup", so triage can tell a setup failure from a result at a glance.

### T-003 · framework
**Seen:** UI tests on prod passed every step, then failed with *"Tearing down "context" exceeded the test timeout"*.

**Root cause:** `video: 'retain-on-failure'`. The shop's animated widgets make video finalisation hang when the
browser context closes.

**Action:** video is off. Full-page screenshots after every step, plus the Playwright trace on failure, give better
evidence anyway.

### T-004 · framework (evidence integrity)
**Seen:** a step that made three API calls left only **one** `02-POST-userslogin-401.json` in its evidence folder.

**Root cause:** evidence files were named per step, so several calls in one step overwrote each other: silent loss of
evidence.

**Action:** files are named `<step>.<sequence>-<label>.json` and written with the `wx` flag, so an overwrite throws an
error instead of losing data.

### T-005 · environment
**Seen:** on **prod** in GitHub Actions, TC-LOGIN-002-01 failed at its last step: the "My account" title was not
found. The other tests passed, and the same test passed locally on the same day.

**Root cause:** the login succeeded (`POST /users/login` returned 200), but loading `/account` returned **403** with a
Cloudflare "are you human" challenge. The demo shop's bot protection blocked the GitHub runner. This says nothing
about REQ-LOGIN-002.

**Action:** by decision of the repo owner, TC-LOGIN-002-01 is left out of the prod job in GitHub Actions. The test and
its expected results are unchanged; it still runs locally and in the `bugs` job. The bot protection is not bypassed.

**Remaining risk:** a broken customer redirect on prod is caught only by a local run, and other UI tests could be
blocked the same way.

### T-006 · environment
**Seen:** on **prod** in GitHub Actions, several API tests failed while the rest passed: some in their *precondition*
step (`test-data setup: registration returned 500`), others timing out on `POST /users/register`
(`apiRequestContext.fetch: Timeout 15000ms exceeded`). The same code passed a few minutes later.

**Root cause:** the public demo API's registration endpoint was briefly unavailable (a 500, or no answer). Logins in
the same run worked. This says nothing about REQ-LOGIN-004 or REQ-LOGIN-009.

**Action:** the `freshCustomer` precondition retries registration up to 3 times, with a new user each time, and only on
a 5xx or no answer. Every attempt is written to the evidence, and the test timeout is extended when a retry happens.
A 4xx still fails at once (see T-002). There is **no** retry where registration is itself the behaviour under test
(TC-LOGIN-009-02), and none at test level (`retries: 0`).

**Remaining risk:** during an outage of the demo API, TC-LOGIN-009-02 still goes red. Triage it as environment, not
as a defect.
