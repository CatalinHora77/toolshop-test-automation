/** A file in a test's evidence folder, with its hash. */
export interface EvidenceFile {
  /** Path relative to the test's evidence folder. */
  file: string;
  sha256: string;
}

export interface EvidenceStep {
  index: number;
  /** Matches the step wording in the approved test case. */
  title: string;
  status: 'passed' | 'failed';
  startedAt: string;
  finishedAt: string;
  /** Page URL when the screenshot was taken (UI steps). */
  url?: string;
  screenshot?: EvidenceFile;
  /** Captured HTTP exchanges or other structured data (API steps). */
  data?: EvidenceFile[];
  /** What the test actually saw, in words (recorded before the assertion). */
  observations?: string[];
  error?: string;
}

export type ManifestStatus = 'running' | 'passed' | 'failed' | 'timedOut' | 'skipped' | 'interrupted';

export interface EvidenceManifest {
  schema: 1;
  runId: string;
  testId: string;
  title: string;
  file: string;
  testCase: string;
  requirements: string[];
  project: string;
  target: { name: string; baseURL: string; apiURL: string };
  browser: string;
  /** Application version and build date as shown in the app footer (UI tests only). */
  appBuild?: string;
  git: { commit: string; dirty: boolean };
  startedAt: string;
  finishedAt?: string;
  /** Set by the fixture, then made final by the evidence reporter. */
  status: ManifestStatus;
  error?: string;
  steps: EvidenceStep[];
  /** Playwright's own artefacts (trace.zip) copied next to the screenshots. */
  extraFiles?: EvidenceFile[];
}
