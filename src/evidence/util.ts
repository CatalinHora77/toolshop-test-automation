import { createHash } from 'node:crypto';

/** Name of the attachment that tells the reporter where a test's manifest.json is. */
export const MANIFEST_ATTACHMENT = 'evidence-manifest-path';

export function sha256(data: Buffer | string): string {
  return createHash('sha256').update(data).digest('hex');
}

/**
 * A file-system-safe name of at most `max` characters. Windows limits paths to
 * 260 characters, so long names are cut and end in a hash of the full text:
 * two long titles that start the same never share a folder.
 */
export function slug(text: string, max = 40): string {
  const full = text
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_]+/g, '-')
    .replace(/-+$/, '');
  if (full.length <= max) return full;
  return `${full.slice(0, max - 7).replace(/-+$/, '')}-${sha256(text).slice(0, 6)}`;
}

export function stripAnsi(text: string): string {
  // eslint-disable-next-line no-control-regex
  return text.replace(/\u001b\[[0-9;]*m/g, '');
}

const HTML_ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, (c) => HTML_ESCAPES[c]);
}
