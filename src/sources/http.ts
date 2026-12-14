import type { Fetch } from './types.ts';

// Identifies the tool, never the user. Some public APIs (rdap.org, crates.io) refuse requests without one.
export const USER_AGENT = 'brand-check/0.1 (+https://github.com/lukaszzychal/brand-check)';
const TIMEOUT_MS = 10_000;

export interface Reply {
  status: number;
  body: unknown;
}

/** GET returning status and parsed JSON (null when not JSON); null on network failure or timeout. */
export async function getJson(fetchImpl: Fetch, url: string, headers: Record<string, string> = {}): Promise<Reply | null> {
  try {
    const res = await fetchImpl(url, {
      headers: { accept: 'application/json', 'user-agent': USER_AGENT, ...headers },
      redirect: 'follow',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const body: unknown = await res.json().catch(() => null);
    return { status: res.status, body };
  } catch {
    return null;
  }
}

/** Narrow unknown JSON safely: registry answers are third-party data. */
export const field = (value: unknown, key: string): unknown =>
  typeof value === 'object' && value !== null ? (value as Record<string, unknown>)[key] : undefined;
export const text = (value: unknown): string | undefined => (typeof value === 'string' ? value : undefined);
export const array = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
