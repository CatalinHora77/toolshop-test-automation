---
name: trace-report
description: Regenerate the traceability matrix and explain coverage, gaps, approval status and defects in plain language, with a recommendation for what to test next. Use for "what's covered", "what's missing", "status report", or before a release decision.
argument-hint: "[area]"
---

# Traceability report

1. Run `npm run trace:check`. If it reports ERRORs, list them first: they are integrity problems (an orphan test, a
   dangling defect link, a stale approval) and they matter more than any coverage number.
2. Read `traceability/matrix.md`.
3. Write a short report:
   - **Coverage:** baselined requirements with approved, automated tests that pass on `prod`, out of all baselined
     requirements.
   - **Not yet reliable:** automated tests whose design is draft or stale. Their results exist but are not valid
     evidence yet.
   - **Gaps:** requirements or ACs with no test case, each with a one-line reason and a suggested approach (for
     example "TOTP: needs an RFC 6238 generator in src/data; about 3 cases").
   - **Defects:** open defects by severity, each with the TC that found it.
   - **Proposed requirements** waiting for PO sign-off.
   - **Recommendation:** the next one to three things to do, by risk.
4. Never edit the matrix by hand: it is generated.
