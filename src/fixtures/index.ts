import { test as base, expect } from '@playwright/test';
import { ToolshopApi } from '../api/toolshop-api';
import { environments, type TargetEnv } from '../config/environments';
import { makeUser, type NewUser } from '../data/users';
import { Evidence, MANIFEST_ATTACHMENT } from '../evidence/evidence';
import { AccountPage } from '../pages/account-page';
import { AdminDashboardPage } from '../pages/admin-dashboard-page';
import { LoginPage } from '../pages/login-page';
import { NavBar } from '../pages/nav-bar';
import { traceDetails, type TraceMeta } from '../trace/traced';

/** Registration attempts when the demo API has a transient 5xx or no answer (T-006). */
const REGISTRATION_ATTEMPTS = 3;

export interface FrameworkOptions {
  /** The environment under test. Set per Playwright project in playwright.config.ts. */
  target: TargetEnv;
}

export interface Pages {
  login: LoginPage;
  nav: NavBar;
  account: AccountPage;
  adminDashboard: AdminDashboardPage;
}

interface Fixtures {
  /** Automatic: every test gets an evidence folder, and an untraced test fails at once. */
  evidence: Evidence;
  /** Page objects. Asking for `ui` makes a test a UI test and turns on per-step screenshots. */
  ui: Pages;
  /** API client; every call is recorded as evidence. */
  api: ToolshopApi;
  /**
   * A customer registered for this test only. Use it for anything that logs in
   * as a customer: shared demo accounts get locked by other people (T-001).
   */
  freshCustomer: NewUser;
}

export const test = base.extend<Fixtures & FrameworkOptions>({
  target: [environments.prod, { option: true }],

  evidence: [
    async ({ target }, use, testInfo) => {
      const evidence = new Evidence(testInfo, target);
      await testInfo.attach(MANIFEST_ATTACHMENT, { body: evidence.manifestFile, contentType: 'text/plain' });
      await use(evidence);
      evidence.finish();
    },
    { auto: true },
  ],

  ui: async ({ page, target, evidence }, use) => {
    evidence.attachPage(page);
    await use({
      login: new LoginPage(page, target),
      nav: new NavBar(page, target),
      account: new AccountPage(page, target),
      adminDashboard: new AdminDashboardPage(page, target),
    });
  },

  api: async ({ request, target, evidence }, use) => {
    await use(new ToolshopApi(request, target, evidence));
  },

  freshCustomer: async ({ api, evidence }, use, testInfo) => {
    const customer = await evidence.step(
      'Precondition: register a fresh customer through the API',
      async () => {
        // The public demo API sometimes answers registration with a 500, or not at all (T-006).
        // This is test-data setup, not the behaviour under test, so a 5xx or no answer is
        // retried here, and only here. Every attempt is recorded. A 4xx is never retried:
        // that is a data or contract problem (T-002).
        let status = 0;
        for (let attempt = 1; attempt <= REGISTRATION_ATTEMPTS; attempt++) {
          const candidate = makeUser(); // a new email each time, in case a timed-out attempt was stored
          try {
            status = (await api.register(candidate)).status;
          } catch (err) {
            status = 0;
            evidence.observe(`setup attempt ${attempt}/${REGISTRATION_ATTEMPTS}: no response: ${(err as Error).message.split('\n')[0]}`);
          }
          if (status === 201) {
            evidence.observe(`customer: ${candidate.email}${attempt > 1 ? ` (setup attempt ${attempt})` : ''}`);
            return candidate;
          }
          if (status >= 400 && status < 500) break;
          if (status) evidence.observe(`setup attempt ${attempt}/${REGISTRATION_ATTEMPTS}: registration returned ${status}`);
          if (attempt < REGISTRATION_ATTEMPTS) {
            testInfo.setTimeout(testInfo.timeout + 20_000); // a retry must not use up the test's own time
            await new Promise((resolve) => setTimeout(resolve, 2000 * attempt));
          }
        }
        // A failure here is a setup problem, not a result for the requirement under test.
        expect(status, `test-data setup: registration returned ${status || 'no response'}`).toBe(201);
        throw new Error('unreachable');
      },
      { screenshot: false },
    );
    await use(customer);
  },
});

/**
 * Declares the trace links of a test. Every test in this framework looks like:
 *
 *   test('TC-LOGIN-001-01 Empty form shows required-field errors',
 *        trace({ tc: 'TC-LOGIN-001-01', req: 'REQ-LOGIN-001', tags: ['@ui'] }),
 *        async ({ ui, evidence }) => { ... });
 *
 * The ids become tags and annotations that the trace matrix and the evidence
 * reporter read.
 */
export function trace(meta: TraceMeta) {
  return traceDetails(meta);
}

export { expect };
