import type { Locator, Page } from '@playwright/test';
import { route, type TargetEnv } from '../config/environments';

export abstract class BasePage {
  constructor(
    protected readonly page: Page,
    protected readonly env: TargetEnv,
  ) {}

  protected async open(appPath: string): Promise<void> {
    await this.page.goto(route(this.env, appPath));
  }

  /** data-test attributes are the app's stable automation contract. Prefer them to CSS or text. */
  protected byTestId(id: string): Locator {
    return this.page.locator(`[data-test="${id}"]`);
  }
}
