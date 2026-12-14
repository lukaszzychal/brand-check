import { distinctivePart } from '../trademarks/assess.ts';
import { normalize } from '../names/similarity.ts';
import { array, field, getJson, text } from './http.ts';
import type { CheckResult, Hit, Source } from './types.ts';

// English Wiktionary describes words of every language: a quick check that a name means nothing awkward abroad.
const MAX_WORDS = 3;
const MAX_LANGUAGES = 8;
const MAX_TEXT = 140;

const plain = (html: string): string => html.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const clip = (s: string): string => (s.length > MAX_TEXT ? `${s.slice(0, MAX_TEXT - 1)}…` : s);

async function lookUp(word: string, ctx: Parameters<Source['run']>[1]): Promise<CheckResult> {
  const base = { source: 'Wiktionary', category: 'meaning' as const, target: word };
  const reply = await getJson(ctx.fetch, `https://en.wiktionary.org/api/rest_v1/page/definition/${encodeURIComponent(word)}`);
  if (reply?.status === 404) return { ...base, status: 'none', hits: [] };
  if (reply?.status !== 200 || typeof reply.body !== 'object' || reply.body === null) return { ...base, status: 'unknown', hits: [] };
  const hits: Hit[] = [];
  for (const entries of Object.values(reply.body)) {
    const first = array(entries)[0];
    const definition = text(field(array(field(first, 'definitions'))[0], 'definition'));
    const language = text(field(first, 'language'));
    if (!language || !definition) continue;
    hits.push({ title: language, detail: clip(`${text(field(first, 'partOfSpeech')) ?? 'Word'}: ${plain(definition)}`), url: `https://en.wiktionary.org/wiki/${encodeURIComponent(word)}` });
    if (hits.length >= MAX_LANGUAGES) break;
  }
  return { ...base, status: hits.length > 0 ? 'found' : 'none', hits };
}

export const wiktionary: Source = {
  id: 'meaning',
  category: 'meaning',
  async run(name, ctx) {
    const words = [...new Set(distinctivePart(name).split(/\s+/).map(normalize).filter(Boolean))].slice(0, MAX_WORDS);
    return Promise.all(words.map((w) => lookUp(w, ctx)));
  },
};
