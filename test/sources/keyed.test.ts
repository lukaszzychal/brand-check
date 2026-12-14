import { describe, it, expect } from 'vitest';
import { companiesHouse } from '../../src/sources/companies-house.ts';
import { pendingSources } from '../../src/sources/pending.ts';
import { ctx, fakeFetch } from './helpers.ts';

describe('Companies House', () => {
  it('is skipped, with a hint, when no API key is set', async () => {
    const fetch = fakeFetch({});
    const [r] = await companiesHouse.run('Elzed', ctx(fetch));
    expect(r).toMatchObject({ status: 'skipped' });
    expect(r?.note).toMatch(/COMPANIES_HOUSE_API_KEY/);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('lists active companies with a similar name, sending the key as basic auth', async () => {
    const fetch = fakeFetch({ 'https://api.company-information.service.gov.uk/search/companies?q=Elzed': { body: { items: [
      { title: 'ELZED LIMITED', company_status: 'active', date_of_creation: '2019-05-01', links: { self: '/company/123' } },
      { title: 'ELZED OLD LTD', company_status: 'dissolved', links: { self: '/company/9' } },
      { title: 'ACME LTD', company_status: 'active', links: { self: '/company/5' } },
    ] } } });
    const [r] = await companiesHouse.run('Elzed Labs', ctx(fetch, { COMPANIES_HOUSE_API_KEY: 'k' }));
    expect(r).toMatchObject({ status: 'found', hits: [{ title: 'ELZED LIMITED', detail: 'active since 2019-05-01', url: 'https://find-and-update.company-information.service.gov.uk/company/123' }] });
    const init = fetch.mock.calls[0]?.[1] ?? {};
    expect((init.headers as Record<string, string>).authorization).toBe(`Basic ${Buffer.from('k:').toString('base64')}`);
  });

  it('says the key was rejected on 401 and never echoes it', async () => {
    const [r] = await companiesHouse.run('Elzed', ctx(fakeFetch({ 'https://api.company-information.service.gov.uk/': { status: 401 } }), { COMPANIES_HOUSE_API_KEY: 'secret-key' }));
    expect(r?.status).toBe('unknown');
    expect(r?.note).toMatch(/rejected/);
    expect(JSON.stringify(r)).not.toContain('secret-key');
  });
});

describe('pending sources', () => {
  it('lists USPTO and CEIDG as skipped with what the owner has to do', async () => {
    const results = await pendingSources.run('Elzed', ctx(fakeFetch({})));
    expect(results.map((r) => [r.source, r.status])).toEqual([['USPTO', 'skipped'], ['CEIDG', 'skipped']]);
    expect(results[0]?.note).toMatch(/USPTO_API_KEY/);
    expect(results[1]?.note).toMatch(/CEIDG_API_TOKEN/);
  });
});
