import { vi } from 'vitest';
import type { Context } from '../../src/sources/types.ts';

type Route = { status?: number; body?: unknown };

/** A fetch that answers by URL prefix; unmatched URLs fail like a network error. */
export function fakeFetch(routes: Record<string, Route>) {
  return vi.fn(async (url: string, _init?: RequestInit) => {
    const key = Object.keys(routes).find((prefix) => url.startsWith(prefix));
    if (!key) throw new Error(`unexpected request ${url}`);
    const { status = 200, body } = routes[key]!;
    return new Response(body === undefined ? null : JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  });
}

export const ctx = (fetch: ReturnType<typeof fakeFetch>, env: Record<string, string> = {}): Context => ({ fetch, env });
