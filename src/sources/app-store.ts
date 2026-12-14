import { similarity } from '../names/similarity.ts';
import { LOOK_ALIKE, distinctivePart } from '../trademarks/assess.ts';
import { array, field, getJson, text } from './http.ts';
import type { Hit, Source } from './types.ts';

// iTunes Search API: public, no key, about 20 calls a minute per IP (Apple answers 403 when exceeded).
const PLATFORMS = [
  { entity: 'software', label: 'iOS' },
  { entity: 'macSoftware', label: 'macOS' },
];

export const appStore: Source = {
  id: 'apps',
  category: 'app',
  async run(name, ctx) {
    const term = distinctivePart(name);
    const hits: Hit[] = [];
    let answered = false;
    for (const { entity, label } of PLATFORMS) {
      const reply = await getJson(ctx.fetch, `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=${entity}&limit=50`);
      if (reply?.status !== 200) continue;
      answered = true;
      for (const app of array(field(reply.body, 'results'))) {
        const title = text(field(app, 'trackName')) ?? '';
        const seller = text(field(app, 'sellerName')) ?? '';
        if (Math.max(similarity(term, title), similarity(term, seller)) < LOOK_ALIKE) continue;
        const url = text(field(app, 'trackViewUrl'));
        if (!hits.some((h) => h.url === url)) hits.push({ title, detail: `${seller} · ${label}`, url });
      }
    }
    const status = !answered ? 'unknown' : hits.length > 0 ? 'found' : 'none';
    return [{ source: 'App Store', category: 'app', target: term, status, hits }];
  },
};
