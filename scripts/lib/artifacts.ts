/**
 * Loads the traceability artifacts (requirements, test cases, defects, the
 * automated tests and the latest results) into one in-memory model. Every
 * script uses this module, so the files have exactly one interpretation.
 */
import { createHash } from 'node:crypto';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';

export const ROOT = path.resolve(__dirname, '..', '..');

// ---------------------------------------------------------------- types

export interface AcceptanceCriterion {
  id: string;
  text: string;
}

export interface Requirement {
  id: string;
  revision: number;
  title: string;
  origin: 'source' | 'derived';
  status: 'proposed' | 'baselined' | 'retired';
  priority?: string;
  statement: string;
  acceptance_criteria: AcceptanceCriterion[];
  notes?: string;
  file: string;
}

export interface Approval {
  status: 'draft' | 'approved' | 'rejected';
  approved_by?: string;
  approved_at?: string;
  content_sha256?: string;
  reviewed_by?: string;
  reviewed_at?: string;
  reason?: string;
}

export interface TestCase {
  id: string;
  title: string;
  level: 'ui' | 'api';
  type: string;
  priority?: string;
  preconditions?: string[];
  data?: unknown[];
  steps: { action: string; expected: string }[];
  automation?: { spec?: string };
  approval: Approval;
  /** Not in the YAML: added when loading. */
  requirement: string;
  file: string;
}

export interface TestCaseFile {
  requirement: string;
  requirement_revision: number;
  coverage: Record<string, string[]>;
  open_questions?: string[];
  cases: TestCase[];
  file: string;
}

export interface Defect {
  id: string;
  title: string;
  status: 'draft' | 'confirmed' | 'rejected' | 'filed' | 'fixed' | 'closed';
  severity: string;
  found_by: { test_case: string; requirement: string; test?: string; run?: string; environment?: string; evidence?: string };
  also_seen_in?: string[];
  github_issue?: string | null;
  file: string;
}

export interface AutomatedTest {
  title: string;
  file: string;
  line: number;
  testCase?: string;
  requirements: string[];
  projects: string[];
}

export interface RunResult {
  runId: string;
  finishedAt: string;
  source: string;
  tests: { title: string; project: string; testCase?: string; requirements: string[]; status: string; evidence?: string }[];
}

// ---------------------------------------------------------------- loaders

const yamlFiles = (dir: string) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.yaml')).sort() : []);

export function loadRequirements(): Requirement[] {
  const dir = path.join(ROOT, 'requirements');
  return yamlFiles(dir).flatMap((f) => {
    const doc = YAML.parse(fs.readFileSync(path.join(dir, f), 'utf8')) ?? {};
    return ((doc.requirements ?? []) as Requirement[]).map((r) => ({ ...r, file: `requirements/${f}` }));
  });
}

export function loadTestCaseFiles(): TestCaseFile[] {
  const dir = path.join(ROOT, 'test-cases');
  return yamlFiles(dir).map((f) => {
    const file = `test-cases/${f}`;
    const doc = YAML.parse(fs.readFileSync(path.join(dir, f), 'utf8')) ?? {};
    const cases = ((doc.cases ?? []) as TestCase[]).map((c) => ({
      ...c,
      approval: c.approval ?? { status: 'draft' },
      requirement: doc.requirement,
      file,
    }));
    return { ...doc, cases, file } as TestCaseFile;
  });
}

export function loadTestCases(): TestCase[] {
  return loadTestCaseFiles().flatMap((f) => f.cases);
}

export function parseFrontmatter(text: string): { data: Record<string, unknown>; body: string } | undefined {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  return m ? { data: YAML.parse(m[1]) ?? {}, body: m[2] } : undefined;
}

export function loadDefects(): Defect[] {
  const dir = path.join(ROOT, 'defects');
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => /^DEF-\d{4}\.md$/.test(f))
    .sort()
    .map((f) => {
      const fm = parseFrontmatter(fs.readFileSync(path.join(dir, f), 'utf8'));
      return { ...((fm?.data ?? {}) as unknown as Defect), file: `defects/${f}` };
    });
}

/** The real test inventory, as Playwright sees it (not a grep of the source). */
export function loadAutomatedTests(): AutomatedTest[] {
  const out = execSync('npx playwright test --list --reporter=json', {
    cwd: ROOT,
    stdio: ['ignore', 'pipe', 'pipe'],
    maxBuffer: 64 * 1024 * 1024,
  }).toString();
  const report = JSON.parse(out.slice(out.indexOf('{')));
  const tests: AutomatedTest[] = [];
  type Ann = { type: string; description?: string };
  type Spec = { title: string; file: string; line: number; tests?: { projectName: string; annotations?: Ann[] }[] };
  type Suite = { file?: string; specs?: Spec[]; suites?: Suite[] };
  const visit = (suite: Suite) => {
    for (const spec of suite.specs ?? []) {
      const annotations = spec.tests?.[0]?.annotations ?? [];
      tests.push({
        title: spec.title,
        file: `tests/${spec.file ?? suite.file}`.replace(/\\/g, '/'),
        line: spec.line,
        testCase: annotations.find((a) => a.type === 'test-case')?.description,
        requirements: annotations.filter((a) => a.type === 'requirement').map((a) => a.description ?? ''),
        projects: (spec.tests ?? []).map((t) => t.projectName),
      });
    }
    for (const child of suite.suites ?? []) visit(child);
  };
  for (const suite of (report.suites ?? []) as Suite[]) visit(suite);
  return tests;
}

/**
 * The latest result per project, from local runs (evidence/runs) and from
 * committed baselines (evidence-archive). The newest run wins, per project.
 */
export function loadLatestResults(): Record<string, RunResult> {
  const runs: RunResult[] = [];
  for (const base of ['evidence/runs', 'evidence-archive']) {
    const dir = path.join(ROOT, base);
    if (!fs.existsSync(dir)) continue;
    for (const name of fs.readdirSync(dir)) {
      const file = path.join(dir, name, 'run.json');
      if (!fs.existsSync(file)) continue;
      const run = JSON.parse(fs.readFileSync(file, 'utf8'));
      runs.push({ runId: run.runId, finishedAt: run.finishedAt, source: `${base}/${name}`, tests: run.tests });
    }
  }
  const latest: Record<string, RunResult> = {};
  for (const run of runs.sort((a, b) => a.finishedAt.localeCompare(b.finishedAt))) {
    for (const project of new Set(run.tests.map((t) => t.project))) {
      latest[project] = { ...run, tests: run.tests.filter((t) => t.project === project) };
    }
  }
  return latest;
}

// ---------------------------------------------------------------- approvals

/** A hash of what a reviewer approves: everything in the case except the approval block. */
export function caseHash(tc: TestCase): string {
  const { approval: _approval, requirement: _requirement, file: _file, ...content } = tc;
  return createHash('sha256').update(canonicalJson(content)).digest('hex');
}

/** JSON with sorted keys, so the hash does not depend on key order or YAML formatting. */
function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value && typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    return `{${Object.keys(obj)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${canonicalJson(obj[k])}`)
      .join(',')}}`;
  }
  return JSON.stringify(value);
}

/** "stale" = approved, but the case was edited after the approval. It needs approving again. */
export type ApprovalState = 'approved' | 'draft' | 'rejected' | 'stale';

export function approvalState(tc: TestCase): ApprovalState {
  if (tc.approval.status !== 'approved') return tc.approval.status;
  return tc.approval.content_sha256 === caseHash(tc) ? 'approved' : 'stale';
}

export function gitUser(): string {
  try {
    const name = execSync('git config user.name', { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    if (name) return name;
  } catch {
    // no git, or no user configured
  }
  return process.env.USERNAME ?? process.env.USER ?? 'unknown';
}
