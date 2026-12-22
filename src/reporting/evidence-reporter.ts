import fs from 'node:fs';
import path from 'node:path';
import type { FullConfig, FullResult, Reporter, TestCase, TestResult } from '@playwright/test/reporter';
import { EVIDENCE_ROOT, gitRevision, runDir, type GitRevision } from '../config/run-context';
import type { EvidenceManifest } from '../evidence/types';
import { MANIFEST_ATTACHMENT, escapeHtml, sha256, stripAnsi } from '../evidence/util';

interface RunEntry {
  title: string;
  project: string;
  testCase?: string;
  requirements: string[];
  status: string;
  expectedStatus: string;
  durationMs: number;
  /** The test's evidence folder, relative to the run folder. */
  evidence?: string;
}

interface RunRecord {
  runId: string;
  startedAt: string;
  finishedAt: string;
  overall: string;
  git: GitRevision;
  projects: Record<string, { baseURL?: string; apiURL?: string }>;
  totals: Record<string, number>;
  tests: RunEntry[];
}

/**
 * Turns the per-test manifests into a record of the whole run:
 *
 *   evidence/runs/<run-id>/run.json     every test's result (machine-readable)
 *   evidence/runs/<run-id>/summary.md   the same as a table: REQ -> TC -> result -> evidence
 *   evidence/runs/<run-id>/index.html   viewer: every step, screenshot and observation
 *   evidence/runs/<run-id>/SHA256SUMS   hash of every file in the run
 *   evidence/latest.json                pointer to the newest run
 */
export default class EvidenceReporter implements Reporter {
  private startedAt = new Date();
  private readonly entries: RunEntry[] = [];
  private readonly projects: RunRecord['projects'] = {};

  onBegin(config: FullConfig): void {
    this.startedAt = new Date();
    for (const project of config.projects) {
      const target = (project.use as { target?: { baseURL: string; apiURL: string } }).target;
      this.projects[project.name] = target ? { baseURL: target.baseURL, apiURL: target.apiURL } : {};
    }
    fs.mkdirSync(runDir(), { recursive: true });
  }

  onTestEnd(test: TestCase, result: TestResult): void {
    const entry: RunEntry = {
      title: test.title,
      project: test.parent.project()?.name ?? 'unknown',
      testCase: test.annotations.find((a) => a.type === 'test-case')?.description,
      requirements: test.annotations.filter((a) => a.type === 'requirement').map((a) => a.description ?? ''),
      status: result.status,
      expectedStatus: test.expectedStatus,
      durationMs: result.duration,
    };

    const manifestPath = result.attachments.find((a) => a.name === MANIFEST_ATTACHMENT)?.body?.toString();
    if (manifestPath && fs.existsSync(manifestPath)) {
      const dir = path.dirname(manifestPath);
      const manifest: EvidenceManifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      manifest.status = result.status;
      manifest.finishedAt ??= new Date().toISOString();
      if (result.error?.message) manifest.error = stripAnsi(result.error.message).slice(0, 4000);
      // Keep Playwright's trace of a failed test next to the screenshots.
      for (const a of result.attachments) {
        if (a.name === 'trace' && a.path && fs.existsSync(a.path)) {
          const file = `trace${path.extname(a.path)}`;
          fs.copyFileSync(a.path, path.join(dir, file));
          (manifest.extraFiles ??= []).push({ file, sha256: sha256(fs.readFileSync(path.join(dir, file))) });
        }
      }
      fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
      entry.evidence = path.relative(runDir(), dir).replace(/\\/g, '/');
    }
    this.entries.push(entry);
  }

  onEnd(result: FullResult): void {
    const dir = runDir();
    const run: RunRecord = {
      runId: path.basename(dir),
      startedAt: this.startedAt.toISOString(),
      finishedAt: new Date().toISOString(),
      overall: result.status,
      git: gitRevision(),
      projects: this.projects,
      totals: tally(this.entries.map((e) => e.status)),
      tests: [...this.entries].sort((a, b) => (a.testCase ?? '').localeCompare(b.testCase ?? '') || a.project.localeCompare(b.project) || a.title.localeCompare(b.title)),
    };
    fs.writeFileSync(path.join(dir, 'run.json'), JSON.stringify(run, null, 2));
    fs.writeFileSync(path.join(dir, 'summary.md'), renderSummary(run));
    fs.writeFileSync(path.join(dir, 'index.html'), renderHtml(run, dir));
    // Written last, so it covers every other file of the run.
    fs.writeFileSync(path.join(dir, 'SHA256SUMS'), checksums(dir));
    const relDir = path.relative(process.cwd(), dir).replace(/\\/g, '/');
    fs.writeFileSync(path.join(EVIDENCE_ROOT, '..', 'latest.json'), JSON.stringify({ runId: run.runId, path: relDir }, null, 2));
    console.log(`\nEvidence: ${relDir}/index.html`);
  }
}

function tally(values: string[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const v of values) out[v] = (out[v] ?? 0) + 1;
  return out;
}

function renderSummary(run: RunRecord): string {
  const result = (status: string) => (status === 'passed' ? 'PASS' : status.toUpperCase());
  return [
    `# Test run ${run.runId}`,
    '',
    `- Started: ${run.startedAt}`,
    `- Finished: ${run.finishedAt}`,
    `- Test code revision: \`${run.git.commit}\`${run.git.dirty ? ' (with uncommitted changes)' : ''}`,
    `- Totals: ${Object.entries(run.totals).map(([k, v]) => `${k} ${v}`).join(', ')}`,
    `- Environments: ${Object.entries(run.projects).map(([k, v]) => `${k} = ${v.baseURL}`).join('; ')}`,
    '',
    '| Requirement | Test case | Test | Env | Result | Evidence |',
    '|---|---|---|---|---|---|',
    ...run.tests.map(
      (t) =>
        `| ${t.requirements.join(', ')} | ${t.testCase ?? '-'} | ${t.title.replace(/\|/g, '\\|')} | ${t.project} | ${result(t.status)} | ${
          t.evidence ? `[manifest](./${encodeURI(t.evidence)}/manifest.json)` : 'none'
        } |`,
    ),
    '',
    'Open `index.html` in this folder to see every step with its screenshot.',
    'Check that nothing was altered with `npm run evidence:verify -- <this folder>`.',
    '',
  ].join('\n');
}

function renderHtml(run: RunRecord, dir: string): string {
  const link = (folder: string, file: string) => escapeHtml(`${folder}/${file}`);
  const sections = run.tests
    .map((t) => {
      if (!t.evidence) return `<section class="test fail"><h2>${escapeHtml(t.title)}</h2><p>No evidence was recorded.</p></section>`;
      const m: EvidenceManifest = JSON.parse(fs.readFileSync(path.join(dir, t.evidence, 'manifest.json'), 'utf8'));
      const rows = m.steps
        .map(
          (s) => `
        <tr class="${s.status}">
          <td>${s.index}</td>
          <td><b>${escapeHtml(s.title)}</b><br><small>${escapeHtml(s.startedAt)}${s.url ? ` · ${escapeHtml(s.url)}` : ''}</small>
            ${(s.observations ?? []).map((o) => `<div class="obs">Observed: ${escapeHtml(o)}</div>`).join('')}
            ${s.error ? `<pre class="err">${escapeHtml(s.error)}</pre>` : ''}
            ${(s.data ?? []).map((d) => `<div><a href="${link(t.evidence!, d.file)}">${escapeHtml(d.file)}</a> <small>sha256 ${d.sha256.slice(0, 12)}…</small></div>`).join('')}
          </td>
          <td class="st">${s.status.toUpperCase()}</td>
          <td>${
            s.screenshot
              ? `<a href="${link(t.evidence!, s.screenshot.file)}"><img loading="lazy" src="${link(t.evidence!, s.screenshot.file)}" alt="step ${s.index}"></a>`
              : '<small>(API step: see the data files)</small>'
          }</td>
        </tr>`,
        )
        .join('');
      const extras = (m.extraFiles ?? []).map((f) => `<a href="${link(t.evidence!, f.file)}">${escapeHtml(f.file)}</a>`).join(' · ');
      return `
      <section class="test ${m.status === 'passed' ? 'pass' : 'fail'}">
        <h2>${escapeHtml(m.title)} <span class="badge">${escapeHtml(m.status.toUpperCase())}</span></h2>
        <p>Requirement <b>${escapeHtml(m.requirements.join(', '))}</b> · test case <b>${escapeHtml(m.testCase)}</b> ·
           env <b>${escapeHtml(m.project)}</b> (${escapeHtml(m.target.baseURL)}) · ${escapeHtml(m.browser)}${m.appBuild ? ` · app ${escapeHtml(m.appBuild)}` : ''} ·
           code <code>${escapeHtml(m.git.commit)}</code> · spec <code>${escapeHtml(m.file)}</code></p>
        ${m.error ? `<pre class="err">${escapeHtml(m.error)}</pre>` : ''}
        ${extras ? `<p>Playwright files: ${extras}</p>` : ''}
        <table><thead><tr><th>#</th><th>Step and observations</th><th>Result</th><th>Screenshot</th></tr></thead><tbody>${rows}</tbody></table>
      </section>`;
    })
    .join('\n');
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Evidence ${escapeHtml(run.runId)}</title>
<style>
body{font:14px/1.45 system-ui,sans-serif;margin:24px auto;color:#1d1d1f;max-width:1400px;padding:0 16px}
h1{margin:0 0 4px}.meta{color:#555;margin-bottom:24px}
.test{border:1px solid #ddd;border-left:6px solid #2e7d32;border-radius:6px;padding:12px 16px;margin:0 0 20px}
.test.fail{border-left-color:#c62828}.badge{font-size:12px;padding:2px 8px;border-radius:10px}
.pass .badge{background:#e8f5e9;color:#2e7d32}.fail .badge{background:#ffebee;color:#c62828}
table{border-collapse:collapse;width:100%}td,th{border-top:1px solid #eee;padding:6px;vertical-align:top;text-align:left}
td img{max-width:360px;border:1px solid #ccc}tr.failed td.st{color:#c62828;font-weight:600}tr.passed td.st{color:#2e7d32}
.obs{background:#f5f7ff;padding:2px 6px;margin-top:4px;border-radius:4px}pre.err{background:#fff4f4;padding:8px;white-space:pre-wrap;font-size:12px}
</style></head><body>
<h1>Evidence for ${escapeHtml(run.runId)}</h1>
<div class="meta">${escapeHtml(run.startedAt)} → ${escapeHtml(run.finishedAt)} · code ${escapeHtml(run.git.commit)}${run.git.dirty ? ' (uncommitted changes)' : ''} ·
${Object.entries(run.totals).map(([k, v]) => `${escapeHtml(k)}: ${v}`).join(', ')}</div>
${sections}
</body></html>`;
}

function checksums(dir: string): string {
  const lines: string[] = [];
  const walk = (d: string) => {
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, entry.name);
      if (entry.isDirectory()) walk(p);
      else if (entry.name !== 'SHA256SUMS') lines.push(`${sha256(fs.readFileSync(p))}  ${path.relative(dir, p).replace(/\\/g, '/')}`);
    }
  };
  walk(dir);
  return `${lines.sort((a, b) => a.slice(66).localeCompare(b.slice(66))).join('\n')}\n`;
}
