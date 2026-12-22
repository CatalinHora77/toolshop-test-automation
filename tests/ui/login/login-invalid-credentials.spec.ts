import { test, trace, expect } from '../../../src/fixtures';
import { WRONG_PASSWORD } from '../../../src/data/users';

// REQ-LOGIN-003: invalid credentials are rejected with a generic message.
// Design: test-cases/REQ-LOGIN-003.yaml

const GENERIC_MESSAGE = 'Invalid email or password';

test(
  'TC-LOGIN-003-01 Wrong password for a registered email is rejected',
  trace({ tc: 'TC-LOGIN-003-01', req: 'REQ-LOGIN-003', tags: ['@ui', '@smoke'] }),
  async ({ ui, evidence, page, freshCustomer }) => {
    await evidence.step('Open the login page', async () => {
      await ui.login.goto();
      await expect(ui.login.form).toBeVisible();
    });

    await evidence.step('Enter a registered email with a wrong password, then submit', async () => {
      const status = await ui.login.loginAndWaitForResponse(freshCustomer.email, WRONG_PASSWORD);
      evidence.observe(`HTTP ${status}; messages shown: ${await ui.login.visibleMessages()}`);
      await expect(ui.login.loginError).toHaveText(GENERIC_MESSAGE);
    });

    await evidence.step('Verify the user is still on the login page and not signed in', async () => {
      evidence.observe(`url=${page.url()}; user menus present: ${await ui.nav.userMenu.count()}`);
      await expect(page).toHaveURL(/\/auth\/login$/);
      await expect(ui.nav.signIn).toBeVisible();
      await expect(ui.nav.userMenu).toHaveCount(0);
    });
  },
);

test(
  'TC-LOGIN-003-02 Unregistered email gets the same generic message',
  trace({ tc: 'TC-LOGIN-003-02', req: 'REQ-LOGIN-003', tags: ['@ui'] }),
  async ({ ui, evidence, page }) => {
    const unregistered = `nobody.${Date.now()}@example.com`;

    await evidence.step('Open the login page', async () => {
      await ui.login.goto();
      await expect(ui.login.form).toBeVisible();
    });

    await evidence.step('Enter an unregistered email with any password, then submit', async () => {
      const status = await ui.login.loginAndWaitForResponse(unregistered, WRONG_PASSWORD);
      evidence.observe(`email used: ${unregistered}; HTTP ${status}; messages shown: ${await ui.login.visibleMessages()}`);
      // The same text as for a wrong password: the app must not reveal which emails exist.
      await expect(ui.login.loginError).toHaveText(GENERIC_MESSAGE);
      await expect(page).toHaveURL(/\/auth\/login$/);
    });
  },
);
