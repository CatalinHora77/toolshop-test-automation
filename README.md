# Toolshop

We built automated test for the login of the [Toolshop](https://practicesoftwaretesting.com) with AI workflow that helps to create this test.
The tests run on two versions of the shop, where we have 18 passing tests on the reference site and 4 defects found on the buggy site.


## To install

| Tool | Needed for |
|---|---|
| [Git](https://git-scm.com/downloads) | Downloading the project |
| [Node.js 22](https://nodejs.org) | Running the tests |
| [Claude Code](https://claude.com/claude-code) | Only for the AI workflow, with your own account |

## Setup Project without Claude

1. git clone  https://github.com/CatalinHora77/toolshop-test-automation.git
2. cd toolshop-test-automation
3. npm ci
4. npx playwright install chromium
5. After run the command "npm test" and you should see test that are passing.

## Setup PRoject With Claude

1. git clone  https://github.com/CatalinHora77/toolshop-test-automation.git
2. cd toolshop-test-automation
3. Open claude and type "/setup-project" this command will install everything you need and run also the tests, but if Node.js is missing you will be noticed and also received the link from where to get it.
**For any issues you can check the [SETUP.md](SETUP.md)**

## Running the tests 

| Command    | What it runs |
|------------|--------------|
| `npm test` | All tests on the reference site |
| `npm run test:bugs` | All tests on the buggy site (failures are expected) |
| `npm run test:all` | Both sites |
| `npm run test:req -- REQ-LOGIN-004 --project=prod` | One requirement on one site |
| `npm run test:headed` | UI tests on the reference site, with the browser visible |
| `npm run test:headed:bugs` | UI tests on the buggy site, with the browser visible (failures are expected) |
| `npm run test:visual` | Opens Playwright's visual mode, where you pick tests and see each step |

With Claude, you can type `/run-tests REQ-LOGIN-004` instead and get a summary of the results.

## Run results

- In the **Evidence:** you need to open "index.html" in the newst folder under `evidence/runs` where you can see the each step with its own screenshot and server responses.
- In the **Traceability** `traceability/matrix.md` we link the requiraments, test, results and defects.

## The AI workflow of the framework

The framework runs the tests while saving the evidence, it works without AI, the AI workflow that can be found in .claude and contains the agents, hooks and skills, help to create what the framework runs, and it has 3 parts:

1. **Skills** are procedures for a task can be found in `.claude/skills/` 
2. **Agents** each have their own roles for example the test-reviewr checks the work of the test-automate becuase we cannot allow the same agent to do its code review since it tends to agree with himself.
3. **Hooks** this are scripts that run automatically and can and should block an action of an AI that wants to edit a test while its test case it not approved. 

For more detail, see [docs/ai-workflow.md](docs/ai-workflow.md) for the AI workflow and [docs/framework.md](docs/framework.md) for how the framework works.

### The steps

1. Write the requirement: AI drafts -> Person confirms it.
2. Design the test case: AI drafts -> Person approves it
3. Write the test: AI writes the test -> another agent revies -> Person reads/reviews and commits 
4. Run and analyse fails: -> AI runs the tests and check defects -> Person confirms the defect

### How to approve (added by Claude)

Only a person can approve, AI is blocked from doing it.

1. Read the test cases in `test-cases/`, or the defect in `defects/`.
2. Run the command in your own terminal:

   ```
   npm run approve -- REQ-LOGIN-001 REQ-LOGIN-001
   ```

   Write the ID twice for now: there is a known bug where the first ID is ignored. In PowerShell, use `npm.cmd` instead of `npm`.
3. Read what is shown. If you agree, type the word it asks for exactly as shown, in capital letters (`APPROVE` for test cases) and (`CONFIRM` for defects).

Your name, the time and a fingerprint of the content are saved in the file. If a test case is changed after that, it needs to be approved again.

### The skills

| Skill    | What it does |
|----------|--------------|
| `/setup-project` - | Sets up the project on a new computer |
| `/qa-pipeline` - | Runs the whole workflow, stopping at each approval |
| `/ingest-requirement` - | Turns a user story into a requirement |
| `/design-test-cases` - | Drafts test cases for a requirement |
| `/automate-test-case` - | Writes tests for approved test cases |
| `/run-tests` - | Runs tests and summarises the results |
| `/triage-failure` - | Works out why tests failed |
| `/file-defect` - | Files a confirmed defect on GitHub |
| `/trace-report` - | Explains what is covered and what is missing |

## Project structure

```
.claude/            skills, agents and hooks
requirements/       the requirements
test-cases/         test case designs
tests/              automated tests (UI and API)
src/                framework code
scripts/            command scripts (approve, trace, archive evidence, file defects)
templates/          templates for test cases and defect reports
evidence-archive/   saved evidence
defects/            defect reports
reviews/            AI review records
traceability/       the coverage matrix
docs/               detailed documentation
```

## Decisions and trade-offs

*A skill that sets up the project* - Here i wanted a skill that sets up the project really fast so i don't have to rely on the README file having no mistakes in its instructions. The downside of this is that without Claude you can't use it, but in this case, the person can follow the SETUP.md instead.

*A person approves the test cases before AI writes the tests* -  This adds a layer of control where we can make sure that everything we wanted is taken into consideration. As a downside it's that is time consuming as a person has to go trough the test case, but still worth it, because we might also have test cases written wrong.

*A new user for every test that needs one* - This way we don't have to deal with blocked users, or with someone using the same user at the same time. As a downside is the time it takes to create a new user whenever is needed.

## What comes next

1. Try the worflow implemented on other parts of the shop since it only has been used on login.
2. Extend the login testing to cover scenarios such as: two-factor auth, blocked/disabled accounts, google/facebook sign-ins.
3. Keep improving on the workflow so it can be more efficient/safe and accurate.

-----------------
The project was build and design most of it by Claude under my guidance.
