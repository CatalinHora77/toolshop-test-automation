---
name: design-test-cases
description: Design test cases for a baselined requirement with explicit test-design techniques, writing test-cases/<REQ-ID>.yaml with full acceptance-criteria coverage, all as drafts for human approval. Use when a requirement has no test cases yet or its revision changed.
argument-hint: <REQ-ID>
---

# Design test cases

Input: `$ARGUMENTS` (one requirement id)

Hand the design to the **`test-designer` subagent**: give it the requirement id and tell it to follow this skill.
Then check its output against the self-check below before you hand over to the person.

## Precondition

The requirement exists and has `status: baselined`. If it is `proposed`, stop: it has to pass CP1 first. The one
exception is a `derived` requirement that the person explicitly asked you to design against; say so in
`open_questions`.

## Design rules

1. **Read** the requirement, `templates/test-cases.yaml` and one existing file (for example
   `test-cases/REQ-LOGIN-004.yaml`) for the format.
2. **Choose techniques on purpose** and list them in `design_techniques`:
   - inputs that fall into classes: equivalence partitioning, one case per class (data-driven variants are fine);
   - limits and thresholds: boundary value analysis (below / at / above);
   - anything with memory (counters, locks, sessions): a state-transition model, written in `model:`;
   - messages and security: error guessing (user enumeration, leaks, generic versus specific errors).
3. **Cover every acceptance criterion.** `coverage:` maps each AC to at least one case. If an AC cannot be tested
   automatically, explain why in `open_questions` and leave it uncovered. Never pretend.
4. **One behaviour per case.** Steps are `action` / `expected`, and the expected results can be observed (exact
   messages, URLs, status codes). The steps become the evidence step titles, so make them readable.
5. **Choose the level.** `api` when the behaviour is server-side (cheaper, less flaky); `ui` when the user-visible
   result is the requirement; both when the AC says "shows" **and** "returns".
6. **Keep test data safe.** Never design a case that can damage a shared account (lock it, disable it, change its
   password): use a fresh user. Write any remaining risk in `risks:` (see T-001 in docs/triage-log.md).
7. **Ids:** `TC-<AREA>-<REQ NNN>-<NN>`, sequential, never reused.
8. Every case gets `approval: { status: draft }`. **Do not** add approver fields; the hook blocks you anyway.
9. Run `npm run validate`.

## Self-check before the hand-off

- [ ] Every AC is covered, or the gap is explained.
- [ ] Each expected result is specific enough that two people would agree on pass or fail.
- [ ] No case depends on another case's side effects.
- [ ] The risks to shared data are dealt with.

## Hand-off (checkpoint CP2)

Reply with a table `TC | title | level | technique | AC`, the open questions, and then:

> Review `test-cases/<REQ>.yaml`. To approve, run in your own terminal: `npm run approve -- <REQ>`
> (or individual TC ids; add `--reject "reason"` to send a case back).

Then stop. Automation starts only after approval, and the `G-SCRIPT` hook enforces that.
