import type { Skippable } from '../cli-args.ts';
import { appStore } from './app-store.ts';
import { availability } from './availability.ts';
import { companiesHouse } from './companies-house.ts';
import { hackerNews } from './hacker-news.ts';
import { pendingSources } from './pending.ts';
import type { Category, CheckResult, Context, Source } from './types.ts';
import { wikidata } from './wikidata.ts';
import { wiktionary } from './wiktionary.ts';

export const SOURCES: Source[] = [availability, appStore, companiesHouse, hackerNews, wikidata, wiktionary, pendingSources];

// Which --skip group hides a result.
const GROUP: Record<Category, Skippable> = {
  handle: 'handles', package: 'handles', app: 'apps', company: 'companies', mention: 'mentions', meaning: 'meaning', trademark: 'trademarks',
};

export async function runChecks(name: string, ctx: Context, skip: Skippable[]): Promise<CheckResult[]> {
  const wanted = SOURCES.filter((s) => s.id === 'pending' || !skip.includes(GROUP[s.category]));
  const results = (await Promise.all(wanted.map((s) => s.run(name, ctx)))).flat();
  return results.filter((r) => !skip.includes(GROUP[r.category]));
}
