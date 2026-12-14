import { describe, it, expect } from 'vitest';
import { manualChecks } from '../src/manual.ts';

describe('manualChecks', () => {
  it('builds ready-to-click search links for sources that cannot be automated', () => {
    const links = manualChecks('Elzed Labs');
    const byLabel = Object.fromEntries(links.map((l) => [l.label, l.url]));
    expect(byLabel['Google']).toBe('https://www.google.com/search?q=%22Elzed%22%20software');
    expect(byLabel['Google Play']).toBe('https://play.google.com/store/search?q=Elzed&c=apps');
    expect(byLabel['X']).toBe('https://x.com/elzedlabs');
    expect(Object.keys(byLabel)).toEqual(expect.arrayContaining(['KRS', 'CEIDG', 'WIPO Global Brand Database', 'Chrome Web Store', 'Product Hunt', 'LinkedIn', 'Instagram']));
    expect(links.every((l) => l.url.startsWith('https://'))).toBe(true);
  });

  it('encodes names so they cannot break out of the URL', () => {
    expect(manualChecks('A&B "C"').find((l) => l.label === 'Google Play')?.url).toBe('https://play.google.com/store/search?q=A%26B%20%22C%22&c=apps');
  });
});
