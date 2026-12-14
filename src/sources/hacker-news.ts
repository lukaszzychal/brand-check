import { distinctivePart } from '../trademarks/assess.ts';
import { array, field, getJson, text } from './http.ts';
import type { Source } from './types.ts';

// Hacker News search by Algolia: public, no key. Shows whether startups or projects already use the name.
const SHOWN = 5;

export const hackerNews: Source = {
  id: 'mentions',
  category: 'mention',
  async run(name, ctx) {
    const term = distinctivePart(name);
    const query = encodeURIComponent(`"${term}"`);
    const reply = await getJson(ctx.fetch, `https://hn.algolia.com/api/v1/search?query=${query}&tags=story&restrictSearchableAttributes=title,url&hitsPerPage=${SHOWN}`);
    const base = { source: 'Hacker News', category: 'mention' as const, target: term };
    if (reply?.status !== 200) return [{ ...base, status: 'unknown', hits: [] }];
    const total = Number(field(reply.body, 'nbHits')) || 0;
    const hits = array(field(reply.body, 'hits')).map((h) => ({
      title: text(field(h, 'title')) ?? '(untitled)',
      detail: (text(field(h, 'created_at')) ?? '').slice(0, 4),
      url: `https://news.ycombinator.com/item?id=${encodeURIComponent(String(field(h, 'objectID')))}`,
    }));
    return [{ ...base, status: total > 0 ? 'found' : 'none', hits, ...(total > 0 ? { note: `${total} stories` } : {}) }];
  },
};
