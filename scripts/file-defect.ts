/**
 * Files a CONFIRMED defect as a GitHub issue, then writes the issue URL back
 * into the defect record, so the link works in both directions.
 *
 *   npm run defect:file -- DEF-0002 --dry-run    print the issue only
 *   npm run defect:file -- DEF-0002              create the issue with the GitHub CLI
 *
 * Only defects that a person has confirmed (`npm run approve -- DEF-xxxx`) are filed.
 * Needs the GitHub CLI (`gh`), logged in, in a repository with a GitHub remote.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import YAML from 'yaml';
import { ROOT } from './lib/artifacts';

const [id, ...rest] = process.argv.slice(2);
const dryRun = rest.includes('--dry-run');
if (!id?.startsWith('DEF-')) {
  console.log('Usage: npm run defect:file -- DEF-0001 [--dry-run]');
  process.exit(2);
}

const file = path.join(ROOT, 'defects', `${id}.md`);
if (!fs.existsSync(file)) {
  console.error(`${id}: defects/${id}.md not found`);
  process.exit(2);
}
const m = fs.readFileSync(file, 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
if (!m) {
  console.error(`${id}: the file has no front matter`);
  process.exit(2);
}
const fm = YAML.parseDocument(m[1]);
const defect = fm.toJS() as {
  title: string;
  status: string;
  severity: string;
  github_issue?: string | null;
  also_seen_in?: string[];
  found_by: { requirement: string; test_case: string; test?: string; environment?: string; run?: string; evidence?: string };
};

if (!dryRun && defect.status !== 'confirmed') {
  console.error(`${id} is "${defect.status}". Only confirmed defects are filed. A person confirms it with: npm run approve -- ${id}`);
  process.exit(3);
}
if (!dryRun && defect.github_issue) {
  console.log(`${id} is already filed: ${defect.github_issue}`);
  process.exit(0);
}

let repoUrl = '';
try {
  repoUrl = execFileSync('gh', ['repo', 'view', '--json', 'url', '-q', '.url'], { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
} catch {
  // Without gh the links stay relative paths; still fine for --dry-run.
}
const branch = (() => {
  try {
    return execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch {
    return 'main';
  }
})();
const link = (p: string) => (repoUrl ? `${repoUrl}/blob/${branch}/${p}` : p);

const fb = defect.found_by;
const body = [
  `**Traceability:** ${fb.requirement} → ${fb.test_case} → this issue  `,
  `**Defect record:** [${id}](${link(`defects/${id}.md`)})  `,
  `**Found by:** \`${fb.test ?? fb.test_case}\` on **${fb.environment ?? '?'}**, run \`${fb.run ?? '?'}\`  `,
  fb.evidence ? `**Evidence:** [${fb.evidence}](${link(fb.evidence)})` : '**Evidence:** (none recorded)',
  defect.also_seen_in?.length ? `**Also seen in:** ${defect.also_seen_in.join(', ')}` : '',
  '',
  m[2].trim(),
].join('\n');
const title = `[${id}] ${defect.title}`;

if (dryRun) {
  console.log(`Title: ${title}\nLabels: defect\n\n${body}`);
  process.exit(0);
}

const bodyFile = path.join(os.tmpdir(), `${id}-issue.md`);
fs.writeFileSync(bodyFile, body);
const url = execFileSync('gh', ['issue', 'create', '--title', title, '--body-file', bodyFile, '--label', 'defect'])
  .toString()
  .trim()
  .split('\n')
  .pop()!;
fm.set('github_issue', url);
fm.set('status', 'filed');
fs.writeFileSync(file, `---\n${fm.toString({ lineWidth: 0 }).trimEnd()}\n---\n${m[2]}`);
console.log(`${id} filed: ${url}`);
