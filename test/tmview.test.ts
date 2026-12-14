import { describe, it, expect, vi } from 'vitest';
import { registryFromEnv, rsqlQuery, TrademarkSearchError } from '../src/trademarks/tmview.ts';

const TOKEN_URL = 'https://euipo.europa.eu/cas-server-webapp/oidc/accessToken';
const SEARCH_URL = 'https://api.euipo.europa.eu/tmview-search/trademarks';
const env = { EUIPO_CLIENT_ID: 'client-id', EUIPO_CLIENT_SECRET: 'client-secret' };

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

function fakeEuipo({ search = json(200, { trademarks: [] }), token = json(200, { access_token: 'tok', expires_in: 3600 }) }: { search?: Response; token?: Response } = {}) {
  return vi.fn(async (url: string, _init?: RequestInit) => (url === TOKEN_URL ? token.clone() : search.clone()));
}

describe('registryFromEnv', () => {
  it('explains what is missing when no EUIPO credentials are set', () => {
    const r = registryFromEnv({});
    expect(r.registry).toBeUndefined();
    expect(r.reason).toMatch(/EUIPO_CLIENT_ID/);
  });

  it('builds a registry when both credentials are set', () => {
    expect(registryFromEnv(env).registry).toBeDefined();
  });
});

describe('rsqlQuery', () => {
  it('asks for fuzzy matches of every spelling plus a contains match on the plain form', () => {
    expect(rsqlQuery('off hours')).toBe('wordMarkSpecification.verbalElement=fuzzy="off hours",wordMarkSpecification.verbalElement==*offhours*');
  });

  it('escapes quotes and backslashes so a name cannot change the query', () => {
    expect(rsqlQuery('a"b\\c')).toBe('wordMarkSpecification.verbalElement=fuzzy="a\\"b\\\\c",wordMarkSpecification.verbalElement==*abc*');
  });
});

describe('TMview registry', () => {
  it('gets a client-credentials token, then searches with it and the client id', async () => {
    const fetch = fakeEuipo();
    await registryFromEnv(env, fetch).registry!.search('elzed', [9]);

    const [tokenUrl, tokenInit] = fetch.mock.calls[0]!;
    expect(tokenUrl).toBe(TOKEN_URL);
    expect(tokenInit?.method).toBe('POST');
    expect((tokenInit?.headers as Record<string, string>).authorization).toBe(`Basic ${Buffer.from('client-id:client-secret').toString('base64')}`);
    expect(String(tokenInit?.body)).toBe('grant_type=client_credentials&scope=uid');

    const [searchUrl, searchInit] = fetch.mock.calls[1]!;
    expect(searchUrl.startsWith(`${SEARCH_URL}?query=`)).toBe(true);
    expect(searchUrl).toContain('size=50');
    const headers = searchInit?.headers as Record<string, string>;
    expect(headers.authorization).toBe('Bearer tok');
    expect(headers['X-IBM-Client-Id']).toBe('client-id');
  });

  it('reuses the token for later searches', async () => {
    const fetch = fakeEuipo();
    const { registry } = registryFromEnv(env, fetch);
    await registry!.search('elzed', [9]);
    await registry!.search('elzed labs', [9]);
    expect(fetch.mock.calls.filter(([u]) => u === TOKEN_URL)).toHaveLength(1);
  });

  it('maps TMview items to trademark records', async () => {
    const fetch = fakeEuipo({ search: json(200, { trademarks: [
      { st13: 'EM500000018000001', registrationOffice: 'EM', status: 'REGISTERED', niceClasses: [9, 42], wordMarkSpecification: { verbalElement: 'ELSED' }, applicants: [{ name: 'Elsed GmbH' }] },
      { st13: 'PL50000000123', registrationOffice: 'PL', status: 'FILED', niceClasses: [9], wordMarkSpecification: { verbalElement: 'elzed' }, applicants: [{ organizationName: 'Elzed sp. z o.o.' }] },
      { st13: 'EM1', registrationOffice: 'EM', status: 'ENDED', niceClasses: [9], wordMarkSpecification: { verbalElement: 'ELZED' } },
      { st13: 'EM2', registrationOffice: 'EM', status: 'EXPIRED', niceClasses: [9], wordMarkSpecification: { verbalElement: 'ELZED' } },
      { st13: 'EM3', registrationOffice: 'EM', status: 'REGISTERED', niceClasses: [25], markFeature: 'FIGURATIVE' },
    ] }) });
    const records = await registryFromEnv(env, fetch).registry!.search('elzed', [9]);
    expect(records).toEqual([
      { id: 'EM500000018000001', name: 'ELSED', office: 'EM', status: 'registered', classes: [9, 42], owner: 'Elsed GmbH', url: 'https://www.tmdn.org/tmview/#/tmview/detail/EM500000018000001' },
      { id: 'PL50000000123', name: 'elzed', office: 'PL', status: 'filed', classes: [9], owner: 'Elzed sp. z o.o.', url: 'https://www.tmdn.org/tmview/#/tmview/detail/PL50000000123' },
      { id: 'EM1', name: 'ELZED', office: 'EM', status: 'withdrawn', classes: [9], owner: undefined, url: 'https://www.tmdn.org/tmview/#/tmview/detail/EM1' },
      { id: 'EM2', name: 'ELZED', office: 'EM', status: 'expired', classes: [9], owner: undefined, url: 'https://www.tmdn.org/tmview/#/tmview/detail/EM2' },
    ]);
  });

  it('says the app is not subscribed when TMview answers "Not registered to plan"', async () => {
    const fetch = fakeEuipo({ search: json(403, { title: 'Forbidden', detail: 'Not registered to plan', status: 403 }) });
    const search = registryFromEnv(env, fetch).registry!.search('elzed', [9]);
    await expect(search).rejects.toThrow(TrademarkSearchError);
    await expect(registryFromEnv(env, fetch).registry!.search('elzed', [9])).rejects.toThrow(/subscribe.*TMview Search/i);
  });

  it('reports rejected credentials without echoing them', async () => {
    const fetch = fakeEuipo({ token: json(401, { error: 'invalid_client' }) });
    const error = await registryFromEnv(env, fetch).registry!.search('elzed', [9]).catch((e: Error) => e);
    expect(String(error)).toMatch(/credentials rejected/i);
    expect(String(error)).not.toContain('client-secret');
  });
});
