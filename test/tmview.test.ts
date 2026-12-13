import { describe, it, expect } from 'vitest';
import { registryFromEnv } from '../src/trademarks/tmview.ts';

describe('registryFromEnv', () => {
  it('explains what is missing when no EUIPO credentials are set', () => {
    const r = registryFromEnv({});
    expect(r.registry).toBeUndefined();
    expect(r.reason).toMatch(/EUIPO_CLIENT_ID/);
  });

  it('does not pretend to search before the TMview endpoints are wired', () => {
    const r = registryFromEnv({ EUIPO_CLIENT_ID: 'id', EUIPO_CLIENT_SECRET: 'secret' });
    expect(r.registry).toBeUndefined();
    expect(r.reason).toMatch(/not wired/i);
    expect(r.reason).not.toContain('secret');
  });
});
