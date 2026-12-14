import { similarity } from '../names/similarity.ts';
import { LOOK_ALIKE, distinctivePart } from '../trademarks/assess.ts';
import { array, field, getJson, text } from './http.ts';
import type { Source } from './types.ts';

// UK company register. Free key: https://developer.company-information.service.gov.uk (600 requests per 5 minutes).
const SITE = 'https://find-and-update.company-information.service.gov.uk';

export const companiesHouse: Source = {
  id: 'companies',
  category: 'company',
  async run(name, ctx) {
    const term = distinctivePart(name);
    const base = { source: 'Companies House (UK)', category: 'company' as const, target: term };
    const key = ctx.env.COMPANIES_HOUSE_API_KEY;
    if (!key) return [{ ...base, status: 'skipped', hits: [], note: 'set COMPANIES_HOUSE_API_KEY in .env (free key)' }];
    const reply = await getJson(ctx.fetch, `https://api.company-information.service.gov.uk/search/companies?q=${encodeURIComponent(term)}&items_per_page=50`, {
      authorization: `Basic ${Buffer.from(`${key}:`).toString('base64')}`,
    });
    if (reply?.status === 401) return [{ ...base, status: 'unknown', hits: [], note: 'API key rejected' }];
    if (reply?.status !== 200) return [{ ...base, status: 'unknown', hits: [] }];
    const hits = array(field(reply.body, 'items'))
      .filter((c) => text(field(c, 'company_status')) === 'active' && similarity(term, text(field(c, 'title')) ?? '') >= LOOK_ALIKE)
      .map((c) => {
        const since = text(field(c, 'date_of_creation'));
        const self = text(field(field(c, 'links'), 'self')) ?? '';
        return { title: text(field(c, 'title')) ?? '', detail: since ? `active since ${since}` : 'active', url: self.startsWith('/') ? `${SITE}${self}` : undefined };
      });
    return [{ ...base, status: hits.length > 0 ? 'found' : 'none', hits }];
  },
};
