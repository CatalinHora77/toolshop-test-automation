/**
 * Prints the approval state of test cases as JSON. The Claude Code guard hook
 * uses it, so the hook and the trace matrix share one definition of "approved",
 * including the detection of stale approvals.
 *
 *   npx tsx scripts/approval-status.ts TC-LOGIN-001-01 TC-LOGIN-004-02
 *   -> {"TC-LOGIN-001-01":"approved","TC-LOGIN-004-02":"draft"}     (an unknown id -> "unknown")
 */
import { approvalState, loadTestCases } from './lib/artifacts';

const cases = new Map(loadTestCases().map((c) => [c.id, c]));
const status: Record<string, string> = {};
for (const id of process.argv.slice(2)) {
  const tc = cases.get(id);
  status[id] = tc ? approvalState(tc) : 'unknown';
}
process.stdout.write(JSON.stringify(status));
