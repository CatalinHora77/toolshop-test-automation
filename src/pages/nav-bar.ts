import { BasePage } from './base-page';

export class NavBar extends BasePage {
  readonly signIn = this.byTestId('nav-sign-in');
  /**
   * The signed-in user's menu. The defective build renders it under another
   * data-test id. Both are accepted, so the CONTENT check (the user's name)
   * decides pass or fail, not a renamed attribute.
   */
  readonly userMenu = this.page.locator('[data-test="nav-menu"], [data-test="nav-user-menu"]');
  readonly signOut = this.byTestId('nav-sign-out');

  /** The user menu text, or "(no user menu)" if there is none: safe to call before an assertion. */
  async userMenuText(): Promise<string> {
    return (await this.userMenu.first().innerText({ timeout: 5000 }).catch(() => '(no user menu)')).trim();
  }

  async logout(): Promise<void> {
    await this.userMenu.click();
    await this.signOut.click();
  }
}
