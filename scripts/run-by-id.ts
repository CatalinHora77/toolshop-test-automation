/**
 * Runs the tests of one or more requirement or test-case ids.
 *
 *   npm run test:req -- REQ-LOGIN-004
 *   npm run test:req -- TC-LOGIN-004-01 TC-LOGIN-004-02 --project=bugs
 */
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { ROOT } from './lib/artifacts';

const args = process.argv.slice(2);
const isId = (a: string) => /^(REQ|TC)-/.test(a);
const ids = args.filter(isId);
const passThrough = args.filter((a) => !isId(a));
if (!ids.length) {
  console.log('Usage: npm run test:req -- <REQ-...|TC-...> [more ids] [playwright options]');
  process.exit(2);
}
// Whole-tag match, so REQ-LOGIN-00 does not also select REQ-LOGIN-001.
const grep = ids.map((id) => `@${id}(\\s|$)`).join('|');
// Call the Playwright CLI directly, without a shell, so the regex arrives unchanged on every OS.
const cli = path.join(ROOT, 'node_modules', '@playwright', 'test', 'cli.js');
const result = spawnSync(process.execPath, [cli, 'test', '--grep', grep, ...passThrough], { stdio: 'inherit', cwd: ROOT });
process.exit(result.status ?? 1);
