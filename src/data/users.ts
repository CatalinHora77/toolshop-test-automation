/**
 * Test data.
 *
 * The demo shop's seeded accounts are shared by everyone on the internet, and a
 * shared customer account gets locked by other people's failed logins
 * (docs/triage-log.md, T-001). So:
 *
 *  - customer-side tests ALWAYS register their own user (the `freshCustomer` fixture);
 *  - only the seeded admin is shared, because admins are never locked (REQ-LOGIN-005).
 */
export const seededUsers = {
  admin: {
    email: process.env.ADMIN_EMAIL ?? 'admin@practicesoftwaretesting.com',
    password: process.env.ADMIN_PASSWORD ?? 'welcome01',
  },
} as const;

export interface NewUser {
  first_name: string;
  last_name: string;
  dob: string;
  phone: string;
  email: string;
  password: string;
  street: string;
  city: string;
  state: string;
  country: string;
  postal_code: string;
}

/** A password that is valid in form but is never a test user's real password. */
export const WRONG_PASSWORD = 'Wr0ng!Pass#0000';

/** A unique, valid user. The password meets the shop's strength rules. */
export function makeUser(overrides: Partial<NewUser> = {}): NewUser {
  const unique = `${Date.now()}${Math.floor(Math.random() * 10_000)}`;
  return {
    first_name: 'Qa',
    // Letters only: the defective build rejects digits in names with a 422, which
    // would turn a data problem into a false failure (T-002).
    last_name: `Auto${digitsToLetters(unique.slice(-6))}`,
    dob: '1990-01-01',
    phone: '0612345678',
    email: `qa.auto.${unique}@example.com`,
    password: 'Str0ng!Pass#2026',
    street: 'Teststraat 1',
    city: 'Austin',
    state: 'TX',
    country: 'US',
    postal_code: '12345',
    ...overrides,
  };
}

export function fullName(user: Pick<NewUser, 'first_name' | 'last_name'>): string {
  return `${user.first_name} ${user.last_name}`;
}

function digitsToLetters(digits: string): string {
  return digits.replace(/\d/g, (d) => 'abcdefghij'[Number(d)]);
}
