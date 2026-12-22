---
name: file-defect
description: File confirmed defects as GitHub issues with full traceability links, and write the issue URL back into the defect record. Use after a person has confirmed defects.
argument-hint: <DEF-ID ...>
disable-model-invocation: true
---

# File defects on GitHub

Input: `$ARGUMENTS`

1. For each id, read `defects/<id>.md`. If its `status` is not `confirmed`, skip it and say why (the script refuses
   too).
2. Show the person the issue: `npm run defect:file -- <id> --dry-run`.
3. Make sure the evidence the defect links to is committed: `found_by.evidence` is under `evidence-archive/` and
   tracked by git (`git ls-files <path>`). If not, stop and ask the person to archive and commit it first, or the
   issue will link to nothing.
4. Ask: "File <ids> as GitHub issues in <repo>?" Creating an issue is visible to others, so wait for a yes.
5. Run `npm run defect:file -- <id>` for each one (the permission settings ask as well).
6. Run `npm run trace` so the matrix shows the issue links, and report the URLs.
