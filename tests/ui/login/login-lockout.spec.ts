import { test, trace, expect } from '../../../src/fixtures';
import { WRONG_PASSWORD } from '../../../src/data/users';

// REQ-LOGIN-004: the account is locked after 3 consecutive failed attempts (what the user sees).
// Design: test-cases/REQ-LOGIN-004.yaml

const LOCKED_MESSAGE = 'Account locked, too many failed attempts. Please contact the administrator.';

test(
  'TC-LOGIN-004-04 Locked-account message is shown on the attempt after three failures',
  trace({ tc: 'TC-LOGIN-004-04', req: 'REQ-LOGIN-004', tags: ['@ui'] }),
  async ({ ui, evidence, freshCustomer }) => {
    await evidence.step('Open the login page', async () => {
      await ui.login.goto();
      await expect(ui.login.form).toBeVisible();
    });

    for (const attempt of [1, 2, 3]) {
      await evidence.step(`Failed attempt ${attempt}: submit the user's email with a wrong password`, async () => {
        // Waiting for the server's answer makes sure the message belongs to this attempt.
        const status = await ui.login.loginAndWaitForResponse(freshCustomer.email, WRONG_PASSWORD);
        evidence.observe(`HTTP ${status}; messages shown: ${await ui.login.visibleMessages()}`);
        await expect(ui.login.loginError).toHaveText('Invalid email or password');
      });
    }

    await evidence.step('Attempt 4: submit a wrong password again', async () => {
      const status = await ui.login.loginAndWaitForResponse(freshCustomer.email, WRONG_PASSWORD);
      evidence.observe(`HTTP ${status}; messages shown: ${await ui.login.visibleMessages()}`);
      await expect(ui.login.loginError).toHaveText(LOCKED_MESSAGE);
    });
  },
);
