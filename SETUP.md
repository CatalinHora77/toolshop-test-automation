# Setup

How to install the project and run the tests for the first time.

**Using Claude Code?** Install Node.js 22, download the project, run `claude` in its folder and type
`/setup-project`. It does the rest of step 2 and step 3 for you. Otherwise, follow the steps below.

## 1. Install the prerequisites

| Tool | Needed for | Check it with |
|---|---|---|
| [Git](https://git-scm.com/downloads) | Downloading the project | `git --version` |
| [Node.js 22](https://nodejs.org) (includes npm) | Running the tests | `node --version` |
| [Claude Code](https://claude.com/claude-code) (optional) | The AI workflow, with your own account | `claude --version` |

You also need internet access: the tests run against the public Toolshop demo sites. No passwords, API keys or
configuration files are needed.

## 2. Download and install

```bash
git clone https://github.com/CatalinHora77/toolshop-test-automation.git
cd toolshop-test-automation
npm ci
npx playwright install chromium
```

On Linux, use `npx playwright install --with-deps chromium` for the last command.

## 3. Check that it works

```bash
npm test
```

Expected result: `18 passed`.

## 4. Run the tests

| Command | What it runs |
|---|---|
| `npm test` | All tests on the reference site (`prod`). Everything should pass. |
| `npm run test:bugs` | All tests on the defective site (`bugs`). 11 failures are expected, caused by 4 known defects. |
| `npm run test:all` | All tests on both sites |
| `npm run test:req -- REQ-LOGIN-004 --project=prod` | One requirement on one site |
| `npm run test:headed` | UI tests on the reference site, with the browser visible |
| `npm run test:headed:bugs` | UI tests on the defective site, with the browser visible (failures are expected) |
| `npm run test:visual` | Playwright's UI mode, where you pick tests and watch each step |

Do not add `--reporter` to these commands: it replaces the reporter that saves the evidence.

## 5. See the results

- **Evidence:** open `index.html` in the newest folder under `evidence/runs/`. It shows the screenshots and server
  responses of every step.
- **Coverage:** [traceability/matrix.md](traceability/matrix.md).
- **Defects:** the [defects](defects/) folder.

## 6. Use the AI workflow (optional)

Start Claude Code in the project folder:

```bash
claude
```

Then type a command, for example:

```
/run-tests REQ-LOGIN-004
/trace-report
```

The whole workflow is described in [docs/ai-workflow.md](docs/ai-workflow.md).

## Troubleshooting

| Problem | Fix |
|---|---|
| `npm` or `node` is not found | Install Node.js, then reopen the terminal |
| `Executable doesn't exist` | Run `npx playwright install chromium` |
| `Could not read package.json` | Run `cd toolshop-test-automation` first |
| PowerShell says running scripts is disabled | Use `npm.cmd` and `npx.cmd` instead of `npm` and `npx` |
| PowerShell ignores the options after `--` | Use `npm.cmd` instead of `npm` |
| Tests time out on the reference site | Check that the [demo shop](https://practicesoftwaretesting.com) opens in a browser, then try again |
