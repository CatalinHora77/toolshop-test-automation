import { BasePage } from './base-page';

export class AdminDashboardPage extends BasePage {
  readonly heading = this.page.getByRole('heading', { level: 1 });

  async goto(): Promise<void> {
    await this.open('/admin/dashboard');
  }

  /** The heading text, or "(none)": safe to call before an assertion. */
  async headingText(): Promise<string> {
    return (await this.heading.first().innerText({ timeout: 5000 }).catch(() => '(none)')).trim();
  }
}
