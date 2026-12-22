/**
 * Re-hashes every file listed in a run's SHA256SUMS, to show that the evidence
 * was not altered after the run.
 *
 *   npm run evidence:verify -- evidence-archive/run-2026-...
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

// Archived runs normally leave out trace.zip (see archive-evidence.ts), so a missing trace is not a failure.
const OPTIONAL = /(^|\/)trace\.zip$/;

export function verifyRun(dir: string): string[] {
  const sumsFile = path.join(dir, 'SHA256SUMS');
  if (!fs.existsSync(sumsFile)) return [`${dir}: no SHA256SUMS file`];
  const problems: string[] = [];
  for (const line of fs.readFileSync(sumsFile, 'utf8').split('\n').filter(Boolean)) {
    const expected = line.slice(0, 64);
    const file = line.slice(66);
    const abs = path.join(dir, file);
    if (!fs.existsSync(abs)) {
      if (!OPTIONAL.test(file)) problems.push(`MISSING  ${file}`);
      continue;
    }
    if (createHash('sha256').update(fs.readFileSync(abs)).digest('hex') !== expected) problems.push(`MODIFIED ${file}`);
  }
  return problems;
}

if (require.main === module) {
  const dir = process.argv[2];
  if (!dir) {
    console.log('Usage: npm run evidence:verify -- <run folder>');
    process.exit(2);
  }
  const problems = verifyRun(path.resolve(dir));
  if (problems.length) {
    console.log(problems.join('\n'));
    process.exit(1);
  }
  console.log(`OK: every file in ${dir} matches SHA256SUMS`);
}
