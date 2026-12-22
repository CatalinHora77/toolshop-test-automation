import { test, trace, expect } from '../../../src/fixtures';
import { fullName, seededUsers } from '../../../src/data/users';

// REQ-LOGIN-002: a successful login redirects by role.
// Design: test-cases/REQ-LOGIN-002.yaml

test(
  'TC-LOGIN-002-01 Customer is redirected to My account after login',
  trace({ tc: 'TC-LOGIN-002-01', req: 'REQ-LOGIN-002', tags: ['@ui', '@smoke'] }),
  async ({ ui, evidence, page, freshCustomer }) => {
    await evidence.step('Open the login page', async () => {
      await ui.login.goto();
      await expect(ui.login.form).toBeVisible();
    });

    await evidence.step('Enter the customer email and password, then submit', async () => {
      await ui.login.login(freshCustomer.email, freshCustomer.password);
      await expect(page).toHaveURL(/\/account$/);
    });

    await evidence.step('Verify the My account page is shown with the customer name in the navigation', async () => {
      evidence.observe(`page title="${(await ui.account.title.innerText({ timeout: 5000 }).catch(() => '(none)')).trim()}"`);
      evidence.observe(`user menu="${await ui.nav.userMenuText()}", expected to contain "${fullName(freshCustomer)}"`);
      await expect(ui.account.title).toHaveText('My account');
      await expect(ui.nav.userMenu).toContainText(fullName(freshCustomer));
    });
  },
);

test(
  'TC-LOGIN-002-02 Admin is redirected to the admin dashboard after login',
  trace({ tc: 'TC-LOGIN-002-02', req: 'REQ-LOGIN-002', tags: ['@ui'] }),
  async ({ ui, evidence, page }) => {
    const admin = seededUsers.admin;

    await evidence.step('Open the login page', async () => {
      await ui.login.goto();
      await expect(ui.login.form).toBeVisible();
    });

    await evidence.step('Enter the admin email and password, then submit', async () => {
      await ui.login.login(admin.email, admin.password);
      await expect(page).toHaveURL(/\/admin\/dashboard$/);
    });

    await evidence.step('Verify the admin dashboard is shown', async () => {
      evidence.observe(`dashboard heading="${await ui.adminDashboard.headingText()}"`);
      await expect(ui.adminDashboard.heading).toBeVisible();
    });
  },
);
