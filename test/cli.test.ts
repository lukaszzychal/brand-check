import { describe, it, expect } from 'vitest';
import { parseArgs } from '../src/cli-args.ts';

describe('parseArgs', () => {
  it('reads names, classes and TLDs with sensible defaults', () => {
    expect(parseArgs(['Elzed Labs', 'Off Hours'])).toEqual({
      names: ['Elzed Labs', 'Off Hours'], classes: [9, 42], tlds: ['com'], trademarks: true, out: undefined,
    });
  });

  it('accepts explicit options', () => {
    expect(parseArgs(['Elzed', '--classes', '9,35,42', '--tlds', 'com,dev,app', '--no-trademarks', '--out', 'r.md'])).toEqual({
      names: ['Elzed'], classes: [9, 35, 42], tlds: ['com', 'dev', 'app'], trademarks: false, out: 'r.md',
    });
  });

  it('rejects bad input with a clear message', () => {
    expect(() => parseArgs([])).toThrow(/at least one name/i);
    expect(() => parseArgs(['X', '--classes', '0,46'])).toThrow(/Nice class/i);
    expect(() => parseArgs(['X', '--tlds', 'c*m'])).toThrow(/TLD/i);
    expect(() => parseArgs(['X', '--wat'])).toThrow(/unknown option/i);
    expect(() => parseArgs(['!!!'])).toThrow(/letter or digit/i);
  });
});
