import type { APIRequestContext } from '@playwright/test';
import type { TargetEnv } from '../config/environments';
import type { NewUser } from '../data/users';
import type { Evidence } from '../evidence/evidence';

export interface ApiResponse<T> {
  status: number;
  body: T;
}

export interface LoginBody {
  access_token?: string;
  token_type?: string;
  expires_in?: number;
  error?: string;
}

/**
 * A thin client for the Toolshop API. Every call is recorded as evidence
 * (request and response, secrets redacted), so API tests leave the same kind
 * of proof as UI tests.
 */
export class ToolshopApi {
  constructor(
    private readonly request: APIRequestContext,
    private readonly env: TargetEnv,
    private readonly evidence: Evidence,
  ) {}

  login(email: string, password: string): Promise<ApiResponse<LoginBody>> {
    return this.send('POST', '/users/login', { email, password });
  }

  me(token: string): Promise<ApiResponse<Record<string, unknown>>> {
    return this.send('GET', '/users/me', undefined, { authorization: `Bearer ${token}` });
  }

  /** Registers a user in the body shape that the target environment expects. */
  register(user: NewUser): Promise<ApiResponse<Record<string, unknown>>> {
    const { street, city, state, country, postal_code, ...person } = user;
    const body =
      this.env.registerShape === 'nested'
        ? { ...person, address: { street, city, state, country, postal_code } }
        : { ...person, address: street, city, state, country, postcode: postal_code };
    return this.send('POST', '/users/register', body);
  }

  private async send<T>(method: 'GET' | 'POST', path: string, data?: unknown, headers: Record<string, string> = {}): Promise<ApiResponse<T>> {
    const url = `${this.env.apiURL}${path}`;
    const sentAt = new Date().toISOString();
    const response = await this.request.fetch(url, {
      method,
      data,
      headers: { accept: 'application/json', ...headers },
      failOnStatusCode: false,
    });
    const text = await response.text();
    let body: unknown;
    try {
      body = JSON.parse(text);
    } catch {
      body = text.slice(0, 2000);
    }
    const responseHeaders = response.headers();
    await this.evidence.recordData(`${method} ${path} ${response.status()}`, {
      request: { method, url, headers, body: data ?? null, sentAt },
      response: {
        status: response.status(),
        headers: Object.fromEntries(['content-type', 'date'].filter((k) => k in responseHeaders).map((k) => [k, responseHeaders[k]])),
        body,
      },
    });
    return { status: response.status(), body: body as T };
  }
}
