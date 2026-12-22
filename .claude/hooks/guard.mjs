#!/usr/bin/env node
/**
 * PreToolUse guard. Turns the workflow's human checkpoints into hard rules that
 * hold even when a prompt is ignored.
 *
 * Exit 0 allows the tool call. Exit 2 blocks it, and stderr goes back to Claude,
 * so it can tell the user what a person needs to do.
 *
 *  G-APPROVAL  An agent never ADDS an approval or confirmation to a test case or
 *              a defect. Only `npm run approve`, run by a person, does that.
 *  G-SCRIPT    An agent writes a spec only for test cases that are approved (and
 *              not stale). No approved design, no automation.
 *  G-EVIDENCE  Evidence is written by test runs only. Agents cannot create, edit
 *              or delete files under evidence/ or evidence-archive/.
 *  G-BASH      Agents cannot run the approval script, file issues directly with
 *              `gh issue create` (`npm run defect:file` checks that a person
 *              confirmed the defect), or delete archived evidence.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const input = JSON.parse(fs.readFileSync(0, 'utf8') || '{}');
const tool = input.tool_name;
const args = input.tool_input || {};

function block(rule, message) {
  process.stderr.write(`[${rule}] ${message}\n`);
  process.exit(2);
}

// ------------------------------------------------------------ shell commands
if (tool === 'Bash' || tool === 'PowerShell') {
  const command = String(args.command || '');
  if (/\bnpm(\.cmd)?\s+run\s+approve\b|\bapprove\.ts\b/.test(command)) {
    block('G-BASH', 'Approvals are a human checkpoint. Ask the user to run `npm run approve -- <ids>` in their own terminal.');
  }
  if (/\bgh\s+issue\s+create\b/.test(command)) {
    block('G-BASH', 'File defects with `npm run defect:file -- DEF-xxxx`, which checks the confirmation and writes the link back.');
  }
  if (/\b(rm|del|rmdir|Remove-Item|mv|move|Move-Item)\b[^|;&]*evidence-archive/.test(command)) {
    block('G-EVIDENCE', 'Archived evidence is a controlled record. Only a person may move or remove it.');
  }
  process.exit(0);
}

// --------------------------------------------------------------- file edits
if (!['Write', 'Edit', 'MultiEdit', 'NotebookEdit'].includes(tool)) process.exit(0);

const rel = path.relative(ROOT, path.resolve(ROOT, args.file_path || args.notebook_path || '')).replace(/\\/g, '/');

if (/^evidence(-archive)?\//.test(rel)) {
  block('G-EVIDENCE', `${rel}: evidence is produced only by test runs and is never edited. Re-run the test instead.`);
}

/** The file content before and after the proposed tool call. */
function contentBeforeAndAfter() {
  const abs = path.resolve(ROOT, rel);
  const before = fs.existsSync(abs) ? fs.readFileSync(abs, 'utf8') : '';
  if (tool === 'Write') return { before, after: String(args.content ?? '') };
  const edits = tool === 'MultiEdit' ? args.edits || [] : [args];
  let after = before;
  for (const e of edits) {
    after = e.replace_all ? after.split(e.old_string).join(e.new_string) : after.replace(e.old_string, () => e.new_string);
  }
  return { before, after };
}

const APPROVAL_MARKERS = [
  /^\s*approved_by\s*:/gm,
  /^\s*content_sha256\s*:/gm,
  /^\s*status\s*:\s*approved\b/gm,
  /^\s*triaged_by\s*:/gm,
  /^status\s*:\s*(confirmed|filed)\b/gm,
];
const countMarkers = (text) => APPROVAL_MARKERS.reduce((n, re) => n + (text.match(re) || []).length, 0);

if (/^test-cases\/.+\.ya?ml$/.test(rel) || /^defects\/DEF-\d+\.md$/.test(rel)) {
  const { before, after } = contentBeforeAndAfter();
  if (countMarkers(after) > countMarkers(before)) {
    block(
      'G-APPROVAL',
      `${rel}: this change adds an approval or confirmation. Agents prepare the work; people sign it off. ` +
        'Keep approval.status as draft (defects: status draft) and ask the user to run `npm run approve -- <id>`.',
    );
  }
  process.exit(0);
}

if (/^tests\/.+\.spec\.ts$/.test(rel)) {
  const { after } = contentBeforeAndAfter();
  const ids = [...new Set([...after.matchAll(/tc:\s*['"`](TC-[A-Z]+-\d{3}-\d{2})['"`]/g)].map((m) => m[1]))];
  if (!ids.length) block('G-SCRIPT', `${rel}: every test is declared with trace({ tc, req }); no test-case id was found.`);

  let status;
  try {
    const tsx = path.join(ROOT, 'node_modules', 'tsx', 'dist', 'cli.mjs');
    const out = execFileSync(process.execPath, [tsx, path.join(ROOT, 'scripts', 'approval-status.ts'), ...ids], { cwd: ROOT });
    status = JSON.parse(out.toString());
  } catch (e) {
    block('G-SCRIPT', `could not check the approval status (${String(e.message).split('\n')[0]}). Run npm ci first.`);
  }
  const notApproved = Object.entries(status).filter(([, state]) => state !== 'approved');
  if (notApproved.length) {
    block(
      'G-SCRIPT',
      `${rel}: ${notApproved.map(([id, state]) => `${id} is ${state.toUpperCase()}`).join(', ')}. ` +
        'Automation is written only for approved test-case designs. Ask the user to review the YAML and run ' +
        `\`npm run approve -- ${notApproved.map(([id]) => id).join(' ')}\`.`,
    );
  }
}
process.exit(0);
