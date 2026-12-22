import type { Request } from '@playwright/test';
import { BasePage } from './base-page';

const isLoginRequest = (r: Request) => r.method() === 'POST' && /\/users\/login(\?|$)/.test(r.url());

export class LoginPage extends BasePage {
  readonly form = this.byTestId('login-form');
  readonly email = this.byTestId('email');
  readonly password = this.byTestId('password');
  readonly submitButton = this.byTestId('login-submit');
  readonly emailError = this.byTestId('email-error');
  readonly passwordError = this.byTestId('password-error');
  /** The server's authentication error: invalid credentials, account locked, ... */
  readonly loginError = this.byTestId('login-error');

  async goto(): Promise<void> {
    await this.open('/auth/login');
    await this.email.waitFor({ state: 'visible' });
  }

  async fill(email: string, password: string): Promise<void> {
    await this.email.fill(email);
    await this.password.fill(password);
  }

  async submit(): Promise<void> {
    await this.submitButton.click();
  }

  async login(email: string, password: string): Promise<void> {
    await this.fill(email, password);
    await this.submit();
  }

  /**
   * Submits and waits for the server's answer, so whatever is on screen
   * afterwards belongs to THIS attempt and not to the previous one.
   * Returns the HTTP status of the login response.
   */
  async loginAndWaitForResponse(email: string, password: string): Promise<number> {
    await this.fill(email, password);
    const [response] = await Promise.all([this.page.waitForResponse((r) => isLoginRequest(r.request())), this.submit()]);
    return response.status();
  }

  /** Counts login requests sent to the server, to prove that client-side validation stopped a submit. */
  countLoginRequests(): { readonly count: number } {
    let count = 0;
    this.page.on('request', (r) => {
      if (isLoginRequest(r)) count++;
    });
    return {
      get count() {
        return count;
      },
    };
  }

  /** The validation and login messages currently visible, as one line, for the evidence. */
  async visibleMessages(): Promise<string> {
    const messages = { 'email-error': this.emailError, 'password-error': this.passwordError, 'login-error': this.loginError };
    await this.emailError.or(this.passwordError).or(this.loginError).first().waitFor({ timeout: 5000 }).catch(() => {
      // None appeared: the result below is "(none)", which is itself the observation.
    });
    const shown: string[] = [];
    for (const [name, locator] of Object.entries(messages)) {
      if (await locator.isVisible()) shown.push(`${name}="${(await locator.innerText()).trim()}"`);
    }
    return shown.join(', ') || '(none)';
  }
}
