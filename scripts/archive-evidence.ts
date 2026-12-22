/**
 * Copies a run from evidence/runs (local scratch, not in git) to
 * evidence-archive (committed), after checking its hashes. Archive the runs
 * that matter: baselines, release candidates, and every run a defect points at.
 *
 *   npm run evidence:archive                    archive the latest run
 *   npm run evidence:archive -- run-2026-...    archive a specific run
 *   ... --with-traces                           keep the (large) Playwright trace files
 */
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './lib/artifacts';
import { verifyRun } from './verify-evidence';

const args = process.argv.slice(2);
const named = args.find((a) => !a.startsWith('--'));
const runId: string = named ?? JSON.parse(fs.readFileSync(path.join(ROOT, 'evidence', 'latest.json'), 'utf8')).runId;
const source = path.join(ROOT, 'evidence', 'runs', runId);
const target = path.join(ROOT, 'evidence-archive', runId);

if (!fs.existsSync(source)) {
  console.error(`Run not found: ${source}`);
  process.exit(1);
}
const problems = verifyRun(source);
if (problems.length) {
  console.error(`Not archived: ${runId} failed its integrity check.\n${problems.join('\n')}`);
  process.exit(1);
}
if (fs.existsSync(target)) {
  console.error(`Not archived: ${path.relative(ROOT, target)} already exists. An archived run is never overwritten.`);
  process.exit(1);
}
fs.cpSync(source, target, { recursive: true });

if (!args.includes('--with-traces')) {
  const dropTraces = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, entry.name);
      if (entry.isDirectory()) dropTraces(p);
      else if (entry.name === 'trace.zip') fs.rmSync(p);
    }
  };
  dropTraces(target);
}
console.log(`Archived ${runId} -> ${path.relative(ROOT, target)}`);
