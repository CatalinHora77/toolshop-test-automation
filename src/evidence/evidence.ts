import fs from 'node:fs';
import path from 'node:path';
import { test, type Page, type TestInfo } from '@playwright/test';
import type { TargetEnv } from '../config/environments';
import { gitRevision, runDir } from '../config/run-context';
import { readTraceMeta } from '../trace/traced';
import { redact } from './redact';
import type { EvidenceFile, EvidenceManifest, EvidenceStep, ManifestStatus } from './types';
import { sha256, slug, stripAnsi } from './util';

export { MANIFEST_ATTACHMENT } from './util';

const MAX_ERROR_CHARS = 4000;
const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Records objective evidence for one test, in its own folder:
 *
 *  - an ordered list of steps, each with timestamps and pass/fail;
 *  - a full-page screenshot after every UI step;
 *  - every HTTP exchange of an API step, with secrets redacted;
 *  - observations: what the test actually saw, in words;
 *  - a SHA-256 of every file it writes.
 *
 * manifest.json names the test case, the requirements, the environment, the
 * browser and the git revision, so a reviewer can judge a result from the
 * folder alone.
 */
export class Evidence {
  readonly dir: string;
  readonly manifestFile: string;
  private readonly manifest: EvidenceManifest;
  private page?: Page;
  private current?: EvidenceStep;

  constructor(
    private readonly testInfo: TestInfo,
    target: TargetEnv,
  ) {
    const trace = readTraceMeta(testInfo);
    this.dir = path.join(runDir(), testInfo.project.name, slug(testInfo.title));
    fs.mkdirSync(this.dir, { recursive: true });
    this.manifestFile = path.join(this.dir, 'manifest.json');
    this.manifest = {
      schema: 1,
      runId: process.env.QA_RUN_ID ?? path.basename(runDir()),
      testId: testInfo.testId,
      title: testInfo.title,
      file: path.relative(process.cwd(), testInfo.file).replace(/\\/g, '/'),
      testCase: trace.testCase,
      requirements: trace.requirements,
      project: testInfo.project.name,
      target: { name: target.name, baseURL: target.baseURL, apiURL: target.apiURL },
      browser: testInfo.project.use.browserName ?? 'chromium',
      git: gitRevision(),
      startedAt: new Date().toISOString(),
      status: 'running',
      steps: [],
    };
    this.save();
  }

  /** Called by the `ui` fixture, so steps get screenshots. API-only tests never open a browser. */
  attachPage(page: Page): void {
    this.page = page;
  }

  /**
   * Runs one test step and records evidence for it, whether it passes or fails.
   * Word the title as the step in the approved test case, so a reviewer can
   * read the evidence and the design side by side.
   */
  async step<T>(title: string, body: () => Promise<T>, options: { screenshot?: boolean } = {}): Promise<T> {
    return test.step(title, async () => {
      const step: EvidenceStep = {
        index: this.manifest.steps.length + 1,
        title,
        status: 'passed',
        startedAt: new Date().toISOString(),
        finishedAt: '',
      };
      this.manifest.steps.push(step);
      this.current = step;
      try {
        return await body();
      } catch (err) {
        step.status = 'failed';
        step.error = stripAnsi(err instanceof Error ? err.message : String(err)).slice(0, MAX_ERROR_CHARS);
        throw err;
      } finally {
        if (options.screenshot !== false) await this.screenshot(step);
        step.finishedAt = new Date().toISOString();
        this.current = undefined;
        this.save();
      }
    });
  }

  /** Records what the test actually observed, on the current step. Call it BEFORE the assertion. */
  observe(text: string): void {
    const step = this.activeStep();
    if (!step) return;
    (step.observations ??= []).push(text);
    this.save();
  }

  /** Stores a captured HTTP exchange (or any JSON) on the current step, with secrets redacted. */
  async recordData(label: string, data: unknown): Promise<void> {
    const step = this.activeStep();
    // <step>.<sequence>: several calls in one step must never overwrite each other (T-004).
    const prefix = `${step ? pad(step.index) : '00'}.${pad((step?.data?.length ?? 0) + 1)}`;
    const file = `${prefix}-${slug(label, 30)}.json`;
    const content = JSON.stringify(redact(data), null, 2);
    // 'wx' fails instead of overwriting: evidence is append-only.
    fs.writeFileSync(path.join(this.dir, file), content, { flag: 'wx' });
    const ref: EvidenceFile = { file, sha256: sha256(content) };
    if (step) (step.data ??= []).push(ref);
    await this.testInfo.attach(`${prefix} ${label}`, { body: content, contentType: 'application/json' });
    this.save();
  }

  /** Called by the fixture after the test body. The reporter writes the final status. */
  finish(): void {
    this.manifest.finishedAt = new Date().toISOString();
    this.manifest.status = (this.testInfo.status ?? 'failed') as ManifestStatus;
    if (this.testInfo.error?.message) this.manifest.error = stripAnsi(this.testInfo.error.message).slice(0, MAX_ERROR_CHARS);
    this.save();
  }

  private activeStep(): EvidenceStep | undefined {
    return this.current ?? this.manifest.steps.at(-1);
  }

  private async screenshot(step: EvidenceStep): Promise<void> {
    if (!this.page || this.page.isClosed()) return;
    try {
      const file = `${pad(step.index)}-${slug(step.title, 30)}.png`;
      const png = await this.page.screenshot({ fullPage: true, timeout: 10_000 });
      fs.writeFileSync(path.join(this.dir, file), png);
      step.url = this.page.url();
      step.screenshot = { file, sha256: sha256(png) };
      this.manifest.appBuild ??= await this.readAppBuild();
      await this.testInfo.attach(`${pad(step.index)} ${step.title}`, { body: png, contentType: 'image/png' });
    } catch (e) {
      (step.observations ??= []).push(`Screenshot could not be taken: ${(e as Error).message.split('\n')[0]}`);
    }
  }

  /** The footer shows the app version and build date, e.g. "v5.0 | Built 2025-01-01": record which build was tested. */
  private async readAppBuild(): Promise<string | undefined> {
    const footer = await this.page
      ?.getByText(/v\d+(\.\d+)+.*Built/)
      .first()
      .textContent({ timeout: 1000 })
      .catch(() => null);
    return footer?.match(/v\d+(\.\d+)+\s*\|\s*Built\s*[\d-]+/)?.[0].replace(/\s+/g, ' ');
  }

  private save(): void {
    fs.writeFileSync(this.manifestFile, JSON.stringify(this.manifest, null, 2));
  }
}
