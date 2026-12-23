# Test run run-2026-12-23T09-54-53-396Z

- Started: 2026-12-23T09:54:53.834Z
- Finished: 2026-12-23T09:56:11.895Z
- Test code revision: `4f29260` (with uncommitted changes)
- Totals: passed 25, failed 11
- Environments: prod = https://practicesoftwaretesting.com; bugs = https://with-bugs.practicesoftwaretesting.com

| Requirement | Test case | Test | Env | Result | Evidence |
|---|---|---|---|---|---|
| REQ-LOGIN-001 | TC-LOGIN-001-01 | TC-LOGIN-001-01 Empty form shows required-field errors | bugs | FAILED | [manifest](./bugs/TC-LOGIN-001-01-Empty-form-shows-3c0b3f/manifest.json) |
| REQ-LOGIN-001 | TC-LOGIN-001-01 | TC-LOGIN-001-01 Empty form shows required-field errors | prod | PASS | [manifest](./prod/TC-LOGIN-001-01-Empty-form-shows-3c0b3f/manifest.json) |
| REQ-LOGIN-001 | TC-LOGIN-001-02 | TC-LOGIN-001-02 Malformed email is rejected [missing-domain] | bugs | FAILED | [manifest](./bugs/TC-LOGIN-001-02-Malformed-email-i-b1919d/manifest.json) |
| REQ-LOGIN-001 | TC-LOGIN-001-02 | TC-LOGIN-001-02 Malformed email is rejected [missing-local-part] | bugs | FAILED | [manifest](./bugs/TC-LOGIN-001-02-Malformed-email-i-8f65ae/manifest.json) |
| REQ-LOGIN-001 | TC-LOGIN-001-02 | TC-LOGIN-001-02 Malformed email is rejected [no-at-sign] | bugs | FAILED | [manifest](./bugs/TC-LOGIN-001-02-Malformed-email-i-031437/manifest.json) |
| REQ-LOGIN-001 | TC-LOGIN-001-02 | TC-LOGIN-001-02 Malformed email is rejected [missing-domain] | prod | PASS | [manifest](./prod/TC-LOGIN-001-02-Malformed-email-i-b1919d/manifest.json) |
| REQ-LOGIN-001 | TC-LOGIN-001-02 | TC-LOGIN-001-02 Malformed email is rejected [missing-local-part] | prod | PASS | [manifest](./prod/TC-LOGIN-001-02-Malformed-email-i-8f65ae/manifest.json) |
| REQ-LOGIN-001 | TC-LOGIN-001-02 | TC-LOGIN-001-02 Malformed email is rejected [no-at-sign] | prod | PASS | [manifest](./prod/TC-LOGIN-001-02-Malformed-email-i-031437/manifest.json) |
| REQ-LOGIN-001 | TC-LOGIN-001-03 | TC-LOGIN-001-03 Valid email with empty password shows only the password error | bugs | FAILED | [manifest](./bugs/TC-LOGIN-001-03-Valid-email-with-4a9232/manifest.json) |
| REQ-LOGIN-001 | TC-LOGIN-001-03 | TC-LOGIN-001-03 Valid email with empty password shows only the password error | prod | PASS | [manifest](./prod/TC-LOGIN-001-03-Valid-email-with-4a9232/manifest.json) |
| REQ-LOGIN-002 | TC-LOGIN-002-01 | TC-LOGIN-002-01 Customer is redirected to My account after login | bugs | FAILED | [manifest](./bugs/TC-LOGIN-002-01-Customer-is-redir-a663b8/manifest.json) |
| REQ-LOGIN-002 | TC-LOGIN-002-01 | TC-LOGIN-002-01 Customer is redirected to My account after login | prod | PASS | [manifest](./prod/TC-LOGIN-002-01-Customer-is-redir-a663b8/manifest.json) |
| REQ-LOGIN-002 | TC-LOGIN-002-02 | TC-LOGIN-002-02 Admin is redirected to the admin dashboard after login | bugs | PASS | [manifest](./bugs/TC-LOGIN-002-02-Admin-is-redirect-25f231/manifest.json) |
| REQ-LOGIN-002 | TC-LOGIN-002-02 | TC-LOGIN-002-02 Admin is redirected to the admin dashboard after login | prod | PASS | [manifest](./prod/TC-LOGIN-002-02-Admin-is-redirect-25f231/manifest.json) |
| REQ-LOGIN-002 | TC-LOGIN-002-03 | TC-LOGIN-002-03 Valid credentials return a bearer token that identifies the user | bugs | PASS | [manifest](./bugs/TC-LOGIN-002-03-Valid-credentials-83e85d/manifest.json) |
| REQ-LOGIN-002 | TC-LOGIN-002-03 | TC-LOGIN-002-03 Valid credentials return a bearer token that identifies the user | prod | PASS | [manifest](./prod/TC-LOGIN-002-03-Valid-credentials-83e85d/manifest.json) |
| REQ-LOGIN-003 | TC-LOGIN-003-01 | TC-LOGIN-003-01 Wrong password for a registered email is rejected | bugs | PASS | [manifest](./bugs/TC-LOGIN-003-01-Wrong-password-fo-59fb62/manifest.json) |
| REQ-LOGIN-003 | TC-LOGIN-003-01 | TC-LOGIN-003-01 Wrong password for a registered email is rejected | prod | PASS | [manifest](./prod/TC-LOGIN-003-01-Wrong-password-fo-59fb62/manifest.json) |
| REQ-LOGIN-003 | TC-LOGIN-003-02 | TC-LOGIN-003-02 Unregistered email gets the same generic message | bugs | PASS | [manifest](./bugs/TC-LOGIN-003-02-Unregistered-emai-60a453/manifest.json) |
| REQ-LOGIN-003 | TC-LOGIN-003-02 | TC-LOGIN-003-02 Unregistered email gets the same generic message | prod | PASS | [manifest](./prod/TC-LOGIN-003-02-Unregistered-emai-60a453/manifest.json) |
| REQ-LOGIN-003 | TC-LOGIN-003-03 | TC-LOGIN-003-03 Wrong password is rejected with 401 and no token | bugs | PASS | [manifest](./bugs/TC-LOGIN-003-03-Wrong-password-is-21b86c/manifest.json) |
| REQ-LOGIN-003 | TC-LOGIN-003-03 | TC-LOGIN-003-03 Wrong password is rejected with 401 and no token | prod | PASS | [manifest](./prod/TC-LOGIN-003-03-Wrong-password-is-21b86c/manifest.json) |
| REQ-LOGIN-004 | TC-LOGIN-004-01 | TC-LOGIN-004-01 Fourth attempt after three consecutive failures returns 423 Locked | bugs | FAILED | [manifest](./bugs/TC-LOGIN-004-01-Fourth-attempt-af-3ce0d5/manifest.json) |
| REQ-LOGIN-004 | TC-LOGIN-004-01 | TC-LOGIN-004-01 Fourth attempt after three consecutive failures returns 423 Locked | prod | PASS | [manifest](./prod/TC-LOGIN-004-01-Fourth-attempt-af-3ce0d5/manifest.json) |
| REQ-LOGIN-004 | TC-LOGIN-004-02 | TC-LOGIN-004-02 A locked account cannot log in even with the correct password | bugs | FAILED | [manifest](./bugs/TC-LOGIN-004-02-A-locked-account-a9c509/manifest.json) |
| REQ-LOGIN-004 | TC-LOGIN-004-02 | TC-LOGIN-004-02 A locked account cannot log in even with the correct password | prod | PASS | [manifest](./prod/TC-LOGIN-004-02-A-locked-account-a9c509/manifest.json) |
| REQ-LOGIN-004 | TC-LOGIN-004-03 | TC-LOGIN-004-03 A successful login resets the failed-attempt counter | bugs | PASS | [manifest](./bugs/TC-LOGIN-004-03-A-successful-logi-c69cd4/manifest.json) |
| REQ-LOGIN-004 | TC-LOGIN-004-03 | TC-LOGIN-004-03 A successful login resets the failed-attempt counter | prod | PASS | [manifest](./prod/TC-LOGIN-004-03-A-successful-logi-c69cd4/manifest.json) |
| REQ-LOGIN-004 | TC-LOGIN-004-04 | TC-LOGIN-004-04 Locked-account message is shown on the attempt after three failures | bugs | FAILED | [manifest](./bugs/TC-LOGIN-004-04-Locked-account-me-ef9b78/manifest.json) |
| REQ-LOGIN-004 | TC-LOGIN-004-04 | TC-LOGIN-004-04 Locked-account message is shown on the attempt after three failures | prod | PASS | [manifest](./prod/TC-LOGIN-004-04-Locked-account-me-ef9b78/manifest.json) |
| REQ-LOGIN-005 | TC-LOGIN-005-01 | TC-LOGIN-005-01 Admin account is not locked after repeated failures | bugs | PASS | [manifest](./bugs/TC-LOGIN-005-01-Admin-account-is-a2afed/manifest.json) |
| REQ-LOGIN-005 | TC-LOGIN-005-01 | TC-LOGIN-005-01 Admin account is not locked after repeated failures | prod | PASS | [manifest](./prod/TC-LOGIN-005-01-Admin-account-is-a2afed/manifest.json) |
| REQ-LOGIN-009 | TC-LOGIN-009-01 | TC-LOGIN-009-01 GET /users/me does not return the password or its hash | bugs | FAILED | [manifest](./bugs/TC-LOGIN-009-01-GET-usersme-does-f7c856/manifest.json) |
| REQ-LOGIN-009 | TC-LOGIN-009-01 | TC-LOGIN-009-01 GET /users/me does not return the password or its hash | prod | PASS | [manifest](./prod/TC-LOGIN-009-01-GET-usersme-does-f7c856/manifest.json) |
| REQ-LOGIN-009 | TC-LOGIN-009-02 | TC-LOGIN-009-02 POST /users/register does not echo the password or its hash | bugs | FAILED | [manifest](./bugs/TC-LOGIN-009-02-POST-usersregiste-87a337/manifest.json) |
| REQ-LOGIN-009 | TC-LOGIN-009-02 | TC-LOGIN-009-02 POST /users/register does not echo the password or its hash | prod | PASS | [manifest](./prod/TC-LOGIN-009-02-POST-usersregiste-87a337/manifest.json) |

Open `index.html` in this folder to see every step with its screenshot.
Check that nothing was altered with `npm run evidence:verify -- <this folder>`.
