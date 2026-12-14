import { describe, it, expect } from 'vitest';
import { availability, slugs } from '../../src/sources/availability.ts';
import { ctx, fakeFetch } from './helpers.ts';

describe('slugs', () => {
  it('checks the full name and its distinctive part', () => {
    expect(slugs('Elzed Labs')).toEqual(['elzedlabs', 'elzed']);
    expect(slugs('Elzed')).toEqual(['elzed']);
  });
});

describe('availability', () => {
  it('maps 404 to free and 200 to taken on GitHub, npm, PyPI and crates.io', async () => {
    const fetch = fakeFetch({
      'https://api.github.com/users/elzedlabs': { status: 404 }, // listed first: prefix match
      'https://api.github.com/users/elzed': { status: 200, body: {} },
      'https://registry.npmjs.org/': { status: 404 },
      'https://pypi.org/pypi/': { status: 404 },
      'https://crates.io/api/v1/crates/': { status: 404 },
      'https://packagist.org/packages/list.json': { body: { packageNames: [] } },
      'https://public.api.bsky.app/': { status: 400, body: { error: 'InvalidRequest', message: 'Unable to resolve handle' } },
    });
    const results = await availability.run('Elzed Labs', ctx(fetch));
    const github = results.filter((r) => r.source === 'GitHub');
    expect(github.map((r) => [r.target, r.status])).toEqual([['elzedlabs', 'free'], ['elzed', 'taken']]);
    expect(github[1]?.hits[0]?.url).toBe('https://github.com/elzed');
    expect(results.filter((r) => r.source !== 'GitHub').every((r) => r.status === 'free')).toBe(true);
    expect(new Set(results.map((r) => r.source))).toEqual(new Set(['GitHub', 'npm', 'PyPI', 'crates.io', 'Packagist', 'Bluesky']));
  });

  it('treats a Packagist vendor with packages and a resolvable Bluesky handle as taken', async () => {
    const fetch = fakeFetch({
      'https://packagist.org/packages/list.json': { body: { packageNames: ['elzed/core'] } },
      'https://public.api.bsky.app/': { body: { did: 'did:plc:x' } },
      'https://': { status: 404 },
    });
    const results = await availability.run('Elzed', ctx(fetch));
    expect(results.find((r) => r.source === 'Packagist')?.status).toBe('taken');
    expect(results.find((r) => r.source === 'Bluesky')?.status).toBe('taken');
  });

  it('says unknown on rate limits and network errors instead of guessing', async () => {
    const fetch = fakeFetch({ 'https://api.github.com/': { status: 403 } });
    const results = await availability.run('Elzed', ctx(fetch));
    expect(results.find((r) => r.source === 'GitHub')?.status).toBe('unknown');
    expect(results.find((r) => r.source === 'npm')?.status).toBe('unknown');
  });

  it('skips slugs too long for a handle', async () => {
    const fetch = fakeFetch({ 'https://': { status: 404 } });
    const results = await availability.run('a'.repeat(60), ctx(fetch));
    expect(results.find((r) => r.source === 'GitHub')).toMatchObject({ status: 'skipped' });
  });
});
