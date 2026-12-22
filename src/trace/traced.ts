import type { TestDetails, TestInfo } from '@playwright/test';

export const REQ_ID = /^REQ-[A-Z]+-\d{3}$/;
export const TC_ID = /^TC-[A-Z]+-\d{3}-\d{2}$/;

export interface TraceMeta {
  /** The approved test case this automated test implements, e.g. TC-LOGIN-004-01. */
  tc: string;
  /** The requirement(s) the test case verifies. Normally one. */
  req: string | string[];
  /** Extra tags, such as '@ui', '@api', '@smoke', '@security'. */
  tags?: string[];
}

/** The requirement a test-case id belongs to: TC-LOGIN-004-01 -> REQ-LOGIN-004. */
export function requirementOf(tcId: string): string {
  return tcId.replace(/^TC-/, 'REQ-').replace(/-\d{2}$/, '');
}

/**
 * Turns trace metadata into Playwright tags and annotations. The tags make
 * `--grep @REQ-LOGIN-004` work; the annotations make the ids readable for every
 * reporter (json, html, evidence). Bad ids fail when the spec file loads.
 */
export function traceDetails(meta: TraceMeta): TestDetails {
  const reqs = Array.isArray(meta.req) ? meta.req : [meta.req];
  if (!TC_ID.test(meta.tc)) throw new Error(`Bad test-case id "${meta.tc}": expected TC-<AREA>-<NNN>-<NN>`);
  for (const r of reqs) {
    if (!REQ_ID.test(r)) throw new Error(`Bad requirement id "${r}": expected REQ-<AREA>-<NNN>`);
  }
  if (!reqs.includes(requirementOf(meta.tc))) {
    throw new Error(`${meta.tc} belongs to ${requirementOf(meta.tc)}, but the test declares ${reqs.join(', ')}`);
  }
  return {
    tag: [`@${meta.tc}`, ...reqs.map((r) => `@${r}`), ...(meta.tags ?? [])],
    annotation: [{ type: 'test-case', description: meta.tc }, ...reqs.map((r) => ({ type: 'requirement', description: r }))],
  };
}

/** Reads the ids back at run time. A test without them is refused: untraced tests are not allowed. */
export function readTraceMeta(testInfo: TestInfo): { testCase: string; requirements: string[] } {
  const testCase = testInfo.annotations.find((a) => a.type === 'test-case')?.description;
  const requirements = testInfo.annotations.filter((a) => a.type === 'requirement').map((a) => a.description ?? '');
  if (!testCase || requirements.length === 0) {
    throw new Error(
      `Test "${testInfo.title}" has no trace metadata. Declare it as test('<TC-ID> title', trace({ tc, req }), ...).`,
    );
  }
  if (!testInfo.title.startsWith(`${testCase} `)) {
    throw new Error(`Test title "${testInfo.title}" must start with its test-case id "${testCase}".`);
  }
  return { testCase, requirements };
}
