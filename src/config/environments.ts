/**
 * The systems under test. Each Playwright project is bound to exactly one target,
 * so every result and every evidence folder says which system it came from.
 */
export type TargetName = 'prod' | 'bugs';

export interface TargetEnv {
  name: TargetName;
  description: string;
  baseURL: string;
  apiURL: string;
  /** The defective build uses hash routing (/#/auth/login); the reference build uses path routing. */
  routePrefix: '' | '/#';
  /** The two APIs expect different registration bodies: a nested address object, or flat address fields. */
  registerShape: 'nested' | 'flat';
}

export const environments: Record<TargetName, TargetEnv> = {
  prod: {
    name: 'prod',
    description: 'Reference build: expected to meet the requirements',
    baseURL: process.env.PROD_BASE_URL ?? 'https://practicesoftwaretesting.com',
    apiURL: process.env.PROD_API_URL ?? 'https://api.practicesoftwaretesting.com',
    routePrefix: '',
    registerShape: 'nested',
  },
  bugs: {
    name: 'bugs',
    description: 'Deliberately defective build: proves that the tests detect defects',
    baseURL: process.env.BUGS_BASE_URL ?? 'https://with-bugs.practicesoftwaretesting.com',
    apiURL: process.env.BUGS_API_URL ?? 'https://api-with-bugs.practicesoftwaretesting.com',
    routePrefix: '/#',
    registerShape: 'flat',
  },
};

/** An app route that works with either routing style. */
export function route(env: TargetEnv, appPath: string): string {
  return `${env.routePrefix}${appPath.startsWith('/') ? appPath : `/${appPath}`}`;
}
