import { execSync } from 'node:child_process';
import path from 'node:path';

/**
 * One run id per `playwright test` invocation. The config sets it in the main
 * process; workers inherit it through the environment, so all of them write
 * into the same run folder.
 */
export function ensureRunId(): string {
  if (!process.env.QA_RUN_ID) {
    process.env.QA_RUN_ID = `run-${new Date().toISOString().replace(/[:.]/g, '-')}`;
  }
  return process.env.QA_RUN_ID;
}

export const EVIDENCE_ROOT = path.resolve(__dirname, '..', '..', 'evidence', 'runs');

export function runDir(): string {
  return path.join(EVIDENCE_ROOT, ensureRunId());
}

export interface GitRevision {
  commit: string;
  /** True when the working tree had uncommitted changes, i.e. the commit alone does not describe the test code. */
  dirty: boolean;
}

/** The revision of the test code, stored in the evidence so a result maps to exact test logic. */
export function gitRevision(): GitRevision {
  const git = (args: string) => execSync(`git ${args}`, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  try {
    return { commit: git('rev-parse --short HEAD'), dirty: git('status --porcelain').length > 0 };
  } catch {
    return { commit: 'no-git', dirty: true };
  }
}
