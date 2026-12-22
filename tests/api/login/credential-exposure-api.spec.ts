import { test, trace, expect } from '../../../src/fixtures';
import { makeUser } from '../../../src/data/users';

// REQ-LOGIN-009 (derived security requirement): responses never expose credential material.
// Design: test-cases/REQ-LOGIN-009.yaml

/**
 * Every key path in a JSON body whose name suggests credential material, at any
 * depth: "password", "password_hash", "user.credentials.salt", ...
 */
function credentialKeys(body: unknown, prefix = ''): string[] {
  if (!body || typeof body !== 'object') return [];
  return Object.entries(body as Record<string, unknown>).flatMap(([key, value]) => {
    const keyPath = prefix ? `${prefix}.${key}` : key;
    return [...(/pass|hash|salt|secret/i.test(key) ? [keyPath] : []), ...credentialKeys(value, keyPath)];
  });
}

test(
  'TC-LOGIN-009-01 GET /users/me does not return the password or its hash',
  trace({ tc: 'TC-LOGIN-009-01', req: 'REQ-LOGIN-009', tags: ['@api', '@security'] }),
  async ({ api, evidence, freshCustomer }) => {
    let token = '';

    await evidence.step('Log in as the customer', async () => {
      const res = await api.login(freshCustomer.email, freshCustomer.password);
      evidence.observe(`status=${res.status}; access_token present: ${!!res.body.access_token}`);
      expect(res.status).toBe(200);
      expect(res.body.access_token, 'access_token present').toBeTruthy();
      token = res.body.access_token!;
    });

    await evidence.step('GET /users/me and inspect the fields returned', async () => {
      const res = await api.me(token);
      evidence.observe(`status=${res.status}; fields returned: ${Object.keys(res.body).join(', ')}`);
      evidence.observe(`credential-like fields: ${credentialKeys(res.body).join(', ') || '(none)'}`);
      expect(res.status).toBe(200);
      expect(credentialKeys(res.body)).toEqual([]);
    });
  },
);

test(
  'TC-LOGIN-009-02 POST /users/register does not echo the password or its hash',
  trace({ tc: 'TC-LOGIN-009-02', req: 'REQ-LOGIN-009', tags: ['@api', '@security'] }),
  async ({ api, evidence }) => {
    await evidence.step('Register a fresh user and inspect the fields returned', async () => {
      const res = await api.register(makeUser());
      evidence.observe(`status=${res.status}; fields returned: ${Object.keys(res.body).join(', ')}`);
      evidence.observe(`credential-like fields: ${credentialKeys(res.body).join(', ') || '(none)'}`);
      expect(res.status).toBe(201);
      expect(credentialKeys(res.body)).toEqual([]);
    });
  },
);
