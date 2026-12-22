---
name: ingest-requirement
description: Turn a user story or requirement text (pasted, a URL, or an existing REQ id to refine) into a structured requirement with a stable ID and atomic acceptance criteria in requirements/*.yaml. Use when a new story needs to enter the traceability baseline.
argument-hint: <user-story URL | pasted text | REQ-ID>
---

# Ingest a requirement

Input: `$ARGUMENTS`

1. **Get the source text.** If it is a URL, fetch it. The Toolshop stories are at
   `https://testsmith-io.github.io/practice-software-testing/#/user-stories/v5` (raw markdown:
   `.../user-stories/v5.md`). Quote the exact sentences you rely on in your reply.
2. **Pick the area file:** `requirements/<area>.yaml`, for example `login.yaml`. Create a new area file only when
   none fits, and copy the header comment from `requirements/login.yaml`.
3. **Assign the id:** the next free `REQ-<AREA>-NNN` in that file. Never reuse or renumber an id. When you refine an
   existing requirement, keep its id and raise its `revision`.
4. **Write the entry:**
   - `statement`: what the system shall do, in one paragraph, in the product's words.
   - `acceptance_criteria`: `AC1..ACn`, each atomic and testable with one observable outcome. Copy UI messages
     character for character: the tests will assert them.
   - `origin: source` when it comes from the story; `derived` when you add it (for example from a security
     baseline), with the reason in `notes`.
   - `status: proposed`. Always. Only a person moves it to `baselined`.
5. **List the ambiguities** in `notes` and in your reply: undefined limits, messages that are not quoted exactly,
   "should" versus "must", and behaviour the story leaves open (for example whether a lock expires). Do not resolve
   them by guessing.
6. Run `npm run validate` (the post-edit hook runs it too).

## Hand-off (checkpoint CP1)

Reply with:
- the new or changed ids and titles;
- the source quote for each acceptance criterion;
- the open questions;
- "Please review `requirements/<file>`. When the wording is right, set `status: baselined`, or tell me what to change."

Then stop.
