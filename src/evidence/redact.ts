/**
 * Evidence must be able to show THAT a secret was present (for example a
 * password hash leaking in an API response) without storing the secret. The
 * key stays and the value is replaced by its length.
 *
 * The pattern is deliberately narrow: over-redaction hides facts a reviewer
 * needs (token_type, for example, is not a secret).
 */
const SENSITIVE_KEY = /pass|secret|authorization|cookie|totp|(^|_)token$/i;

export function redact<T>(value: T): T {
  return walk(value) as T;
}

function walk(value: unknown, key?: string): unknown {
  if (key && SENSITIVE_KEY.test(key) && value !== null && value !== undefined && typeof value !== 'object') {
    return `«redacted: ${String(value).length} chars»`;
  }
  if (Array.isArray(value)) return value.map((item) => walk(item));
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, walk(v, k)]));
  }
  return value;
}
