---
name: setup-project
description: Set up this project on a new computer - check Git and Node.js, install the packages and the test browser, then run the tests to prove it works. Use for "set up the project", "install everything", "get me up and running", or when tests fail because something is not installed.
argument-hint: "[--skip-tests]"
---

# Set up the project

Input: `$ARGUMENTS`

Goal: take someone from a fresh download to a passing test run. They may be new to this, so explain each step in one
plain sentence. Run the steps in order, and stop at the first one that fails.

## 1. Check the prerequisites
Run `git --version`, `node --version` and `npm --version`, and check that `package.json` is in the current folder.

- **Node.js missing or older than 22:** stop. Ask the person to install Node.js 22 from https://nodejs.org, reopen
  the terminal and run `/setup-project` again. Never install or upgrade system software yourself.
- **Newer than 22:** carry on, but mention that the project is tested with version 22.
- **Git missing:** carry on. Git is needed to commit, and without it the evidence records no commit.

## 2. Install the packages
Run `npm ci`. It installs the exact versions in `package-lock.json` and replaces any existing `node_modules`.
Do not use `npm install` or `npm audit fix`: they can change the locked versions.

## 3. Install the test browser
- Windows and Mac: `npx playwright install chromium`
- Linux: the browser also needs system packages, which need admin rights. Ask the person to run
  `npx playwright install --with-deps chromium` in their own terminal.

## 4. Check the project
Run `npm run typecheck` and `npm run validate`. Both must finish without errors.

## 5. Run the tests
Skip this step if the input contains `--skip-tests`, and then say in the summary that no test run proved the setup.

Run `npm test`. It uses the public demo shop, so it needs internet access. Expected: every test passes.

If tests fail, read the error before suggesting anything:
- `Executable doesn't exist`: repeat step 3.
- Timeouts or network errors: ask the person to check that https://practicesoftwaretesting.com opens in their
  browser, then run the tests once more.
- Anything else: report it and suggest `/triage-failure`. Never change a test to make the setup pass.

## 6. Summarise
A short table of each step and its real result, then:
- the path of the evidence report (`index.html` in the newest folder under `evidence/runs/`);
- what to try next: `npm run test:bugs` (failures are expected there), `/run-tests`, `/trace-report`, and `SETUP.md`.

Say the project is ready only if the tests ran and passed.

## Never
- Never approve test cases or defects, or archive evidence, as part of the setup.
- Never commit or push.
