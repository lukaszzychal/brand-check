import { describe, it, expect, vi } from 'vitest';
import { checkDomain } from '../src/domains/rdap.ts';

const respond = (status: number) => vi.fn(async () => new Response(null, { status }));

describe('checkDomain over RDAP', () => {
  it('reports a domain the registry does not know as available', async () => {
    const fetch = respond(404);
    expect(await checkDomain('elzedlabs.com', fetch)).toBe('available');
    expect(fetch).toHaveBeenCalledWith('https://rdap.org/domain/elzedlabs.com', expect.objectContaining({ headers: expect.objectContaining({ 'user-agent': 'brand-check/0.1' }) }));
  });

  it('reports a registered domain as taken', async () => {
    expect(await checkDomain('google.com', respond(200))).toBe('taken');
  });

  it('says unknown on rate limits, server errors and network failures', async () => {
    expect(await checkDomain('a.com', respond(429))).toBe('unknown');
    expect(await checkDomain('a.com', respond(503))).toBe('unknown');
    expect(await checkDomain('a.com', vi.fn(async () => { throw new Error('offline'); }))).toBe('unknown');
  });

  it('refuses anything that is not a plain domain name', async () => {
    const fetch = respond(404);
    await expect(checkDomain('a.com/../x', fetch)).rejects.toThrow(/invalid domain/i);
    await expect(checkDomain('http://a.com', fetch)).rejects.toThrow(/invalid domain/i);
    expect(fetch).not.toHaveBeenCalled();
  });
});
