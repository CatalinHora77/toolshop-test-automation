/**
 * HUMAN CHECKPOINT. Records a person's approval of work an agent prepared.
 *
 *   npm run approve -- TC-LOGIN-004-01 TC-LOGIN-004-02    approve test cases
 *   npm run approve -- REQ-LOGIN-004                      approve every case in test-cases/REQ-LOGIN-004.yaml
 *   npm run approve -- DEF-0002                           confirm a drafted defect
 *   npm run approve -- TC-LOGIN-001-02 --reject "missing boundary for a 256-character email"
 *
 * Why it works this way:
 * - It refuses to run without an interactive terminal, and inside a Claude Code
 *   session. An agent can prepare the work, but cannot sign it off. The project
 *   hooks block it as well.
 * - An approval stores a SHA-256 of the exact content approved. If anyone, or
 *   any agent, edits the case afterwards, it is reported as STALE until a person
 *   approves it again.
 */
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import YAML from 'yaml';
import { ROOT, caseHash, gitUser, loadTestCases, type TestCase } from './lib/artifacts';

type Prompt = readline.Interface;

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const rejectAt = args.indexOf('--reject');
  const rejectReason = rejectAt >= 0 ? args[rejectAt + 1] : undefined;
  const ids = args.filter((a, i) => !a.startsWith('--') && (rejectAt < 0 || i !== rejectAt + 1));

  if (!ids.length || (rejectAt >= 0 && !rejectReason)) {
    console.log('Usage: npm run approve -- <TC-...|REQ-...|DEF-...> [more ids] [--reject "reason"]');
    process.exit(2);
  }
  if (process.env.CLAUDECODE || process.env.CLAUDE_CODE_ENTRYPOINT) {
    console.error('Refused: approvals are given by a person in their own terminal, not by an agent session.');
    process.exit(3);
  }
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    console.error('Refused: approving needs an interactive terminal (no piping, no CI).');
    process.exit(3);
  }

  const reviewer = gitUser();
  const prompt = readline.createInterface({ input: process.stdin, output: process.stdout });
  try {
    const caseIds = ids.filter((id) => id.startsWith('TC-') || id.startsWith('REQ-'));
    if (caseIds.length) await reviewCases(caseIds, reviewer, prompt, rejectReason);
    for (const id of ids.filter((i) => i.startsWith('DEF-'))) await reviewDefect(id, reviewer, prompt, rejectReason);
  } finally {
    prompt.close();
  }
}

async function reviewCases(ids: string[], reviewer: string, prompt: Prompt, rejectReason?: string): Promise<void> {
  const all = loadTestCases();
  const selected: TestCase[] = [];
  for (const id of ids) {
    const found = id.startsWith('REQ-') ? all.filter((c) => c.requirement === id) : all.filter((c) => c.id === id);
    if (!found.length) throw new Error(`No test case found for ${id}`);
    selected.push(...found.filter((c) => !selected.includes(c)));
  }

  for (const c of selected) {
    console.log(`\n=== ${c.id}  ${c.title}   [${c.requirement}, ${c.level}, ${c.type}]   now: ${c.approval.status}`);
    if (c.preconditions?.length) console.log(`  Preconditions: ${c.preconditions.join('; ')}`);
    if (c.data?.length) console.log(`  Data: ${JSON.stringify(c.data)}`);
    c.steps.forEach((s, i) => console.log(`  ${i + 1}. ${s.action}\n     -> ${s.expected}`));
    if (c.automation?.spec) console.log(`  Automation: ${c.automation.spec}`);
  }

  const verb = rejectReason ? 'REJECT' : 'APPROVE';
  const answer = await prompt.question(`\n${reviewer}, type ${verb} to ${verb.toLowerCase()} the ${selected.length} test case(s) above: `);
  if (answer.trim() !== verb) {
    console.log('Nothing was recorded.');
    return;
  }

  const byFile = new Map<string, TestCase[]>();
  for (const c of selected) byFile.set(c.file, [...(byFile.get(c.file) ?? []), c]);
  const now = new Date().toISOString();
  for (const [file, cases] of byFile) {
    const abs = path.join(ROOT, file);
    const doc = YAML.parseDocument(fs.readFileSync(abs, 'utf8'));
    const items = (doc.get('cases') as YAML.YAMLSeq).items;
    for (const c of cases) {
      const index = items.findIndex((node) => (node as YAML.YAMLMap).get('id') === c.id);
      const approval = rejectReason
        ? { status: 'rejected', reviewed_by: reviewer, reviewed_at: now, reason: rejectReason }
        : { status: 'approved', approved_by: reviewer, approved_at: now, content_sha256: caseHash(c) };
      doc.setIn(['cases', index, 'approval'], doc.createNode(approval));
    }
    fs.writeFileSync(abs, doc.toString({ lineWidth: 0 }));
  }
  console.log(`Recorded: ${verb.toLowerCase()} by ${reviewer} for ${selected.map((c) => c.id).join(', ')}`);
}

async function reviewDefect(id: string, reviewer: string, prompt: Prompt, rejectReason?: string): Promise<void> {
  const abs = path.join(ROOT, 'defects', `${id}.md`);
  if (!fs.existsSync(abs)) throw new Error(`${id}: defects/${id}.md not found`);
  const m = fs.readFileSync(abs, 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) throw new Error(`${id}: the file has no front matter`);
  const fm = YAML.parseDocument(m[1]);
  console.log(`\n=== ${id}: ${fm.get('title')}   (status: ${fm.get('status')}, severity: ${fm.get('severity')})`);
  console.log(m[2].split('\n').slice(0, 40).join('\n'));

  const verb = rejectReason ? 'REJECT' : 'CONFIRM';
  const answer = await prompt.question(`\n${reviewer}, have you checked the evidence? Type ${verb} to ${verb.toLowerCase()} ${id}: `);
  if (answer.trim() !== verb) {
    console.log('Nothing was recorded.');
    return;
  }
  fm.set('status', rejectReason ? 'rejected' : 'confirmed');
  fm.set('triaged_by', reviewer);
  fm.set('triaged_at', new Date().toISOString());
  if (rejectReason) fm.set('rejection_reason', rejectReason);
  fs.writeFileSync(abs, `---\n${fm.toString({ lineWidth: 0 }).trimEnd()}\n---\n${m[2]}`);
  console.log(`${id} ${rejectReason ? 'rejected' : 'confirmed'} by ${reviewer}.`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
