import { BasePage } from './base-page';

export class AccountPage extends BasePage {
  readonly title = this.byTestId('page-title');

  async goto(): Promise<void> {
    await this.open('/account');
  }
}
