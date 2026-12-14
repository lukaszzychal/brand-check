import { similarity } from '../names/similarity.ts';
import { LOOK_ALIKE, distinctivePart } from '../trademarks/assess.ts';
import { array, field, getJson, text } from './http.ts';
import type { Source } from './types.ts';

// Wikidata: known companies, products, places and people with this name. Public API, no key.
export const wikidata: Source = {
  id: 'mentions',
  category: 'mention',
  async run(name, ctx) {
    const term = distinctivePart(name);
    const url = `https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(term)}&language=en&uselang=en&type=item&limit=20&format=json`;
    const reply = await getJson(ctx.fetch, url);
    const base = { source: 'Wikidata', category: 'mention' as const, target: term };
    if (reply?.status !== 200) return [{ ...base, status: 'unknown', hits: [] }];
    const hits = array(field(reply.body, 'search'))
      .filter((e) => similarity(term, text(field(e, 'label')) ?? '') >= LOOK_ALIKE)
      .map((e) => ({ title: text(field(e, 'label')) ?? '', detail: text(field(e, 'description')), url: text(field(e, 'concepturi')) }));
    return [{ ...base, status: hits.length > 0 ? 'found' : 'none', hits }];
  },
};
