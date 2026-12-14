import { normalize } from '../names/similarity.ts';
import { distinctivePart } from '../trademarks/assess.ts';
import { array, field, getJson } from './http.ts';
import type { Category, CheckResult, CheckStatus, Context, Source } from './types.ts';

/** The name as a handle or package name: full ("elzedlabs") and distinctive part ("elzed"). */
export function slugs(name: string): string[] {
  return [...new Set([normalize(name), normalize(distinctivePart(name))])].filter(Boolean);
}

interface Registry {
  source: string;
  category: Category;
  maxLength: number;
  url: (slug: string) => string;
  page: (slug: string) => string;
  /** Default: 404 means free, 200 means taken. */
  read?: (status: number, body: unknown) => CheckStatus;
}

const REGISTRIES: Registry[] = [
  { source: 'GitHub', category: 'handle', maxLength: 39, url: (s) => `https://api.github.com/users/${s}`, page: (s) => `https://github.com/${s}` },
  { source: 'npm', category: 'package', maxLength: 214, url: (s) => `https://registry.npmjs.org/${s}`, page: (s) => `https://www.npmjs.com/package/${s}` },
  { source: 'PyPI', category: 'package', maxLength: 100, url: (s) => `https://pypi.org/pypi/${s}/json`, page: (s) => `https://pypi.org/project/${s}/` },
  { source: 'crates.io', category: 'package', maxLength: 64, url: (s) => `https://crates.io/api/v1/crates/${s}`, page: (s) => `https://crates.io/crates/${s}` },
  {
    source: 'Packagist', category: 'package', maxLength: 100,
    url: (s) => `https://packagist.org/packages/list.json?vendor=${s}`,
    page: (s) => `https://packagist.org/packages/${s}/`,
    read: (status, body) => (status !== 200 ? 'unknown' : array(field(body, 'packageNames')).length > 0 ? 'taken' : 'free'),
  },
  {
    source: 'Bluesky', category: 'handle', maxLength: 18, // the first label of a bsky.social handle
    url: (s) => `https://public.api.bsky.app/xrpc/com.atproto.identity.resolveHandle?handle=${s}.bsky.social`,
    page: (s) => `https://bsky.app/profile/${s}.bsky.social`,
    read: (status, body) => (status === 200 ? 'taken' : status === 400 && /unable to resolve/i.test(String(field(body, 'message'))) ? 'free' : 'unknown'),
  },
];

const byStatus = (status: number): CheckStatus => (status === 404 ? 'free' : status === 200 ? 'taken' : 'unknown');

async function check(registry: Registry, slug: string, ctx: Context): Promise<CheckResult> {
  const base = { source: registry.source, category: registry.category, target: slug };
  if (slug.length > registry.maxLength) return { ...base, status: 'skipped', hits: [], note: 'too long for this site' };
  const reply = await getJson(ctx.fetch, registry.url(slug));
  const status = reply ? (registry.read ?? byStatus)(reply.status, reply.body) : 'unknown';
  return { ...base, status, hits: status === 'taken' ? [{ title: slug, url: registry.page(slug) }] : [] };
}

export const availability: Source = {
  id: 'handles',
  category: 'handle',
  async run(name, ctx) {
    const jobs = REGISTRIES.flatMap((r) => slugs(name).map((s) => check(r, s, ctx)));
    return Promise.all(jobs);
  },
};
