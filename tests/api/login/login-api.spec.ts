import { test, trace, expect } from '../../../src/fixtures';
import { WRONG_PASSWORD } from '../../../src/data/users';

// API checks for REQ-LOGIN-002 and REQ-LOGIN-003.
// Design: test-cases/REQ-LOGIN-002.yaml, test-cases/REQ-LOGIN-003.yaml

test(
  'TC-LOGIN-002-03 Valid credentials return a bearer token that identifies the user',
  trace({ tc: 'TC-LOGIN-002-03', req: 'REQ-LOGIN-002', tags: ['@api', '@smoke'] }),
  async ({ api, evidence, freshCustomer }) => {
    let token = '';

    await evidence.step('POST /users/login with the customer credentials', async () => {
      const res = await api.login(freshCustomer.email, freshCustomer.password);
      evidence.observe(`status=${res.status}; token_type=${res.body.token_type}; expires_in=${res.body.expires_in}; access_token present: ${!!res.body.access_token}`);
      expect(res.status).toBe(200);
      expect(res.body.access_token, 'access_token present').toBeTruthy();
      expect(res.body.token_type).toBe('bearer');
      expect(res.body.expires_in).toBeGreaterThan(0);
      token = res.body.access_token!;
    });

    await evidence.step('GET /users/me with the token', async () => {
      const res = await api.me(token);
      evidence.observe(`status=${res.status}; email=${String(res.body.email)}`);
      expect(res.status).toBe(200);
      expect(res.body.email).toBe(freshCustomer.email);
    });
  },
);

test(
  'TC-LOGIN-003-03 Wrong password is rejected with 401 and no token',
  trace({ tc: 'TC-LOGIN-003-03', req: 'REQ-LOGIN-003', tags: ['@api'] }),
  async ({ api, evidence, freshCustomer }) => {
    await evidence.step('POST /users/login with a registered email and a wrong password', async () => {
      const res = await api.login(freshCustomer.email, WRONG_PASSWORD);
      evidence.observe(`status=${res.status}; access_token present: ${!!res.body.access_token}`);
      expect(res.status).toBe(401);
      expect(res.body.access_token).toBeUndefined();
    });
  },
);
