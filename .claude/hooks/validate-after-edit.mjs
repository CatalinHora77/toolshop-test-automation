#!/usr/bin/env node
/**
 * PostToolUse. After an edit to a requirement, test case or defect, run the
 * schema validator and hand any errors straight back to Claude (exit 2), so a
 * broken id, a dangling coverage entry or a malformed defect is fixed in the
 * same turn.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const input = JSON.parse(fs.readFileSync(0, 'utf8') || '{}');
const file = input.tool_input?.file_path;
if (!file) process.exit(0);

const rel = path.relative(ROOT, path.resolve(ROOT, file)).replace(/\\/g, '/');
if (!/^(requirements|test-cases|defects)\//.test(rel)) process.exit(0);

try {
  const tsx = path.join(ROOT, 'node_modules', 'tsx', 'dist', 'cli.mjs');
  execFileSync(process.execPath, [tsx, path.join(ROOT, 'scripts', 'validate-artifacts.ts')], { cwd: ROOT, stdio: 'pipe' });
} catch (e) {
  process.stderr.write(`Artifact validation failed after editing ${rel}:\n${e.stdout?.toString() ?? ''}${e.stderr?.toString() ?? ''}`);
  process.exit(2);
}
process.exit(0);
