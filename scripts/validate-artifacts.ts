/**
 * Schema checks on the requirements, test cases and defects. Fast and offline.
 * The Claude Code hook runs it after every edit of an artifact, so a malformed
 * file is caught the moment it is written.
 *
 *   npm run validate
 */
import { REQ_ID, TC_ID, requirementOf } from '../src/trace/traced';
import { loadDefects, loadRequirements, loadTestCaseFiles } from './lib/artifacts';

const errors: string[] = [];
const fail = (where: string, message: string) => errors.push(`${where}: ${message}`);
const oneOf = (value: unknown, allowed: string[]) => allowed.includes(value as string);

// ---- requirements
const requirements = loadRequirements();
const reqIds = new Set<string>();
for (const r of requirements) {
  const at = `${r.file} ${r.id}`;
  if (!REQ_ID.test(r.id ?? '')) fail(at, 'bad requirement id (expected REQ-<AREA>-NNN)');
  if (reqIds.has(r.id)) fail(at, 'duplicate requirement id');
  reqIds.add(r.id);
  if (!oneOf(r.origin, ['source', 'derived'])) fail(at, 'origin must be source or derived');
  if (!oneOf(r.status, ['proposed', 'baselined', 'retired'])) fail(at, 'status must be proposed, baselined or retired');
  if (!Number.isInteger(r.revision)) fail(at, 'revision must be an integer');
  if (!r.acceptance_criteria?.length) fail(at, 'needs at least one acceptance criterion');
  const acIds = new Set<string>();
  for (const ac of r.acceptance_criteria ?? []) {
    if (!/^AC\d+$/.test(ac.id)) fail(at, `bad acceptance criterion id ${ac.id}`);
    if (acIds.has(ac.id)) fail(at, `duplicate ${ac.id}`);
    acIds.add(ac.id);
  }
}

// ---- test cases
const tcIds = new Set<string>();
for (const f of loadTestCaseFiles()) {
  if (!reqIds.has(f.requirement)) fail(f.file, `unknown requirement ${f.requirement}`);
  if (!f.file.endsWith(`/${f.requirement}.yaml`)) fail(f.file, `the file must be named ${f.requirement}.yaml`);
  const acs = new Set(requirements.find((r) => r.id === f.requirement)?.acceptance_criteria.map((a) => a.id) ?? []);
  for (const [ac, ids] of Object.entries(f.coverage ?? {})) {
    if (!acs.has(ac)) fail(f.file, `coverage names ${ac}, which ${f.requirement} does not have`);
    for (const id of ids ?? []) if (!f.cases.some((c) => c.id === id)) fail(f.file, `coverage.${ac} lists ${id}, which is not in this file`);
  }
  for (const c of f.cases) {
    const at = `${f.file} ${c.id}`;
    if (!TC_ID.test(c.id ?? '')) fail(at, 'bad test case id (expected TC-<AREA>-NNN-NN)');
    else if (requirementOf(c.id) !== f.requirement) fail(at, `the id must start with ${f.requirement.replace('REQ-', 'TC-')}-`);
    if (tcIds.has(c.id)) fail(at, 'duplicate test case id');
    tcIds.add(c.id);
    if (!oneOf(c.level, ['ui', 'api'])) fail(at, 'level must be ui or api');
    if (!c.steps?.length) fail(at, 'needs steps');
    for (const [i, s] of (c.steps ?? []).entries()) if (!s.action || !s.expected) fail(at, `step ${i + 1} needs an action and an expected result`);
    if (!oneOf(c.approval?.status, ['draft', 'approved', 'rejected'])) fail(at, 'approval.status must be draft, approved or rejected');
    if (c.approval?.status === 'approved' && (!c.approval.approved_by || !c.approval.content_sha256)) {
      fail(at, 'approved without approved_by and content_sha256: approvals are recorded only by `npm run approve`');
    }
  }
}

// ---- defects
const defIds = new Set<string>();
for (const d of loadDefects()) {
  const at = d.file;
  if (!/^DEF-\d{4}$/.test(d.id ?? '')) fail(at, 'bad defect id (expected DEF-NNNN)');
  if (!d.file.endsWith(`/${d.id}.md`)) fail(at, 'the file name must match the id');
  if (defIds.has(d.id)) fail(at, 'duplicate defect id');
  defIds.add(d.id);
  if (!oneOf(d.status, ['draft', 'confirmed', 'rejected', 'filed', 'fixed', 'closed'])) fail(at, 'bad status');
  if (!oneOf(d.severity, ['critical', 'high', 'medium', 'low'])) fail(at, 'severity must be critical, high, medium or low');
  if (!d.found_by?.test_case || !d.found_by?.requirement) fail(at, 'found_by.test_case and found_by.requirement are mandatory');
  else if (!tcIds.has(d.found_by.test_case)) fail(at, `found_by.test_case ${d.found_by.test_case} does not exist`);
  for (const id of d.also_seen_in ?? []) if (!tcIds.has(id)) fail(at, `also_seen_in lists ${id}, which does not exist`);
}

if (errors.length) {
  console.log(errors.map((e) => `ERROR ${e}`).join('\n'));
  process.exit(1);
}
console.log(`OK: ${reqIds.size} requirements, ${tcIds.size} test cases, ${defIds.size} defects`);
