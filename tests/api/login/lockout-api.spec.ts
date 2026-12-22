import { test, trace, expect } from '../../../src/fixtures';
import { seededUsers, WRONG_PASSWORD } from '../../../src/data/users';

// REQ-LOGIN-004 (lockout) and REQ-LOGIN-005 (admins are never locked), at API level.
// Design: test-cases/REQ-LOGIN-004.yaml, test-cases/REQ-LOGIN-005.yaml
// State model: Active --fail x3--> Locked; a successful login resets the count.

const LOCKED_MESSAGE = 'Account locked, too many failed attempts. Please contact the administrator.';

test(
  'TC-LOGIN-004-01 Fourth attempt after three consecutive failures returns 423 Locked',
  trace({ tc: 'TC-LOGIN-004-01', req: 'REQ-LOGIN-004', tags: ['@api'] }),
  async ({ api, evidence, freshCustomer: user }) => {
    for (const attempt of [1, 2, 3]) {
      await evidence.step(`Failed attempt ${attempt}: wrong password`, async () => {
        const res = await api.login(user.email, WRONG_PASSWORD);
        evidence.observe(`status=${res.status}`);
        expect(res.status).toBe(401);
      });
    }

    await evidence.step('Attempt 4: wrong password', async () => {
      const res = await api.login(user.email, WRONG_PASSWORD);
      evidence.observe(`status=${res.status} body=${JSON.stringify(res.body)}`);
      expect(res.status).toBe(423);
      expect(res.body.error).toBe(LOCKED_MESSAGE);
    });
  },
);

test(
  'TC-LOGIN-004-02 A locked account cannot log in even with the correct password',
  trace({ tc: 'TC-LOGIN-004-02', req: 'REQ-LOGIN-004', tags: ['@api'] }),
  async ({ api, evidence, freshCustomer: user }) => {
    await evidence.step('Lock the account with three failed attempts', async () => {
      // Every refusal is asserted, so a 423 in the next step provably comes from the
      // lockout and not from a build that refuses every login.
      const statuses: number[] = [];
      for (let i = 0; i < 3; i++) statuses.push((await api.login(user.email, WRONG_PASSWORD)).status);
      evidence.observe(`statuses=${statuses.join(', ')}`);
      expect(statuses).toEqual([401, 401, 401]);
    });

    await evidence.step('Log in with the correct password', async () => {
      const res = await api.login(user.email, user.password);
      evidence.observe(`status=${res.status}; access_token present: ${!!res.body.access_token}`);
      expect(res.status).toBe(423);
      expect(res.body.access_token).toBeUndefined();
    });
  },
);

test(
  'TC-LOGIN-004-03 A successful login resets the failed-attempt counter',
  trace({ tc: 'TC-LOGIN-004-03', req: 'REQ-LOGIN-004', tags: ['@api'] }),
  async ({ api, evidence, freshCustomer: user }) => {
    const failTwice = async () => {
      const statuses = [(await api.login(user.email, WRONG_PASSWORD)).status, (await api.login(user.email, WRONG_PASSWORD)).status];
      evidence.observe(`statuses=${statuses.join(', ')}`);
      expect(statuses).toEqual([401, 401]);
    };
    const succeed = async () => {
      const res = await api.login(user.email, user.password);
      evidence.observe(`status=${res.status}`);
      expect(res.status).toBe(200);
    };

    await evidence.step('Two failed attempts (below the threshold)', failTwice);
    await evidence.step('Correct password', succeed);
    await evidence.step('Two more failed attempts (4 failures in total, but not consecutive)', failTwice);
    await evidence.step('Correct password again', succeed);
  },
);

test(
  'TC-LOGIN-005-01 Admin account is not locked after repeated failures',
  trace({ tc: 'TC-LOGIN-005-01', req: 'REQ-LOGIN-005', tags: ['@api'] }),
  async ({ api, evidence }) => {
    const admin = seededUsers.admin;

    await evidence.step('Four failed admin login attempts', async () => {
      const statuses: number[] = [];
      for (let i = 0; i < 4; i++) statuses.push((await api.login(admin.email, WRONG_PASSWORD)).status);
      evidence.observe(`statuses=${statuses.join(', ')}`);
      expect(statuses).toEqual([401, 401, 401, 401]);
    });

    await evidence.step('Admin logs in with the correct password', async () => {
      const res = await api.login(admin.email, admin.password);
      evidence.observe(`status=${res.status}; access_token present: ${!!res.body.access_token}`);
      expect(res.status).toBe(200);
      expect(res.body.access_token).toBeTruthy();
    });
  },
);
