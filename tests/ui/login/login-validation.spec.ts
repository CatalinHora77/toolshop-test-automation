import { test, trace, expect } from '../../../src/fixtures';

// REQ-LOGIN-001: the login form validates input before submitting.
// Design: test-cases/REQ-LOGIN-001.yaml
//
// "The form is not submitted" is checked by counting login requests: the URL alone
// cannot prove it, because a rejected login also stays on /auth/login.

const ANY_PASSWORD = 'Any!Passw0rd';

test(
  'TC-LOGIN-001-01 Empty form shows required-field errors',
  trace({ tc: 'TC-LOGIN-001-01', req: 'REQ-LOGIN-001', tags: ['@ui', '@smoke'] }),
  async ({ ui, evidence, page }) => {
    await evidence.step('Open the login page', async () => {
      await ui.login.goto();
      await expect(ui.login.form).toBeVisible();
      await expect(ui.login.email).toBeVisible();
      await expect(ui.login.password).toBeVisible();
    });
    const loginRequests = ui.login.countLoginRequests();

    await evidence.step('Submit the form without entering email or password', async () => {
      await ui.login.submit();
      evidence.observe(`messages shown: ${await ui.login.visibleMessages()}`);
      evidence.observe(`login requests sent to the server: ${loginRequests.count}`);
      await expect(ui.login.emailError).toHaveText('Email is required');
      await expect(ui.login.passwordError).toHaveText('Password is required');
      expect(loginRequests.count, 'no login request may be sent for invalid input').toBe(0);
      await expect(page).toHaveURL(/\/auth\/login$/);
    });
  },
);

// One test per equivalence class of malformed email (the YAML `data`), so each
// leaves its own evidence and fails on its own.
const malformedEmails = [
  { label: 'no-at-sign', email: 'plainaddress' },
  { label: 'missing-domain', email: 'jane.doe@' },
  { label: 'missing-local-part', email: '@example.com' },
];

for (const { label, email } of malformedEmails) {
  test(
    `TC-LOGIN-001-02 Malformed email is rejected [${label}]`,
    trace({ tc: 'TC-LOGIN-001-02', req: 'REQ-LOGIN-001', tags: ['@ui'] }),
    async ({ ui, evidence, page }) => {
      await evidence.step('Open the login page', async () => {
        await ui.login.goto();
        await expect(ui.login.form).toBeVisible();
      });
      const loginRequests = ui.login.countLoginRequests();

      await evidence.step(`Enter malformed email "${email}" and a non-empty password, then submit`, async () => {
        await ui.login.login(email, ANY_PASSWORD);
        evidence.observe(`messages shown: ${await ui.login.visibleMessages()}`);
        evidence.observe(`login requests sent to the server: ${loginRequests.count}`);
        await expect(ui.login.emailError).toHaveText('Email format is invalid');
        expect(loginRequests.count, 'no login request may be sent for invalid input').toBe(0);
        await expect(page).toHaveURL(/\/auth\/login$/);
      });
    },
  );
}

test(
  'TC-LOGIN-001-03 Valid email with empty password shows only the password error',
  trace({ tc: 'TC-LOGIN-001-03', req: 'REQ-LOGIN-001', tags: ['@ui'] }),
  async ({ ui, evidence, page, freshCustomer }) => {
    await evidence.step('Open the login page', async () => {
      await ui.login.goto();
      await expect(ui.login.form).toBeVisible();
    });
    const loginRequests = ui.login.countLoginRequests();

    await evidence.step('Enter a registered email, leave the password empty, then submit', async () => {
      await ui.login.login(freshCustomer.email, '');
      evidence.observe(`messages shown: ${await ui.login.visibleMessages()}`);
      evidence.observe(`login requests sent to the server: ${loginRequests.count}`);
      await expect(ui.login.passwordError).toHaveText('Password is required');
      await expect(ui.login.emailError).toBeHidden();
      expect(loginRequests.count, 'no login request may be sent for invalid input').toBe(0);
      await expect(page).toHaveURL(/\/auth\/login$/);
    });
  },
);
