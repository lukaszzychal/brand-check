import { describe, it, expect } from 'vitest';
import { appStore } from '../../src/sources/app-store.ts';
import { hackerNews } from '../../src/sources/hacker-news.ts';
import { wikidata } from '../../src/sources/wikidata.ts';
import { wiktionary } from '../../src/sources/wiktionary.ts';
import { ctx, fakeFetch } from './helpers.ts';

describe('App Store (iTunes Search API)', () => {
  it('lists iOS and macOS apps whose name or seller looks like the brand', async () => {
    const fetch = fakeFetch({
      'https://itunes.apple.com/search?term=Elzed&entity=software&': { body: { results: [
        { trackName: 'Elzed Notes', sellerName: 'Someone', trackViewUrl: 'https://apps.apple.com/app/1' },
        { trackName: 'Calculator', sellerName: 'Other Ltd', trackViewUrl: 'https://apps.apple.com/app/2' },
      ] } },
      'https://itunes.apple.com/search?term=Elzed&entity=macSoftware&': { body: { results: [
        { trackName: 'Paint', sellerName: 'ELZED Inc.', trackViewUrl: 'https://apps.apple.com/app/3' },
      ] } },
    });
    const [r] = await appStore.run('Elzed Labs', ctx(fetch));
    expect(r).toMatchObject({ source: 'App Store', category: 'app', status: 'found' });
    expect(r?.hits.map((h) => h.url)).toEqual(['https://apps.apple.com/app/1', 'https://apps.apple.com/app/3']);
  });

  it('reports none when nothing is alike, unknown when Apple refuses (403)', async () => {
    const none = await appStore.run('Elzed', ctx(fakeFetch({ 'https://itunes.apple.com/': { body: { results: [] } } })));
    expect(none[0]?.status).toBe('none');
    const refused = await appStore.run('Elzed', ctx(fakeFetch({ 'https://itunes.apple.com/': { status: 403 } })));
    expect(refused[0]?.status).toBe('unknown');
  });
});

describe('Hacker News (Algolia)', () => {
  it('counts stories that mention the exact name', async () => {
    const fetch = fakeFetch({ 'https://hn.algolia.com/api/v1/search?query=%22Elzed%22': { body: { nbHits: 12, hits: [{ objectID: '42', title: 'Show HN: Elzed', created_at: '2025-03-01T00:00:00Z' }] } } });
    const [r] = await hackerNews.run('Elzed Labs', ctx(fetch));
    expect(r).toMatchObject({ status: 'found', note: '12 stories' });
    expect(r?.hits[0]).toEqual({ title: 'Show HN: Elzed', detail: '2025', url: 'https://news.ycombinator.com/item?id=42' });
    expect(String(fetch.mock.calls[0]?.[0])).toContain('restrictSearchableAttributes=title,url');
  });
  it('reports none for zero hits', async () => {
    const [r] = await hackerNews.run('Elzed', ctx(fakeFetch({ 'https://hn.algolia.com/': { body: { nbHits: 0, hits: [] } } })));
    expect(r?.status).toBe('none');
  });
});

describe('Wikidata', () => {
  it('keeps only entities whose label looks like the brand', async () => {
    const fetch = fakeFetch({ 'https://www.wikidata.org/w/api.php': { body: { search: [
      { label: 'Elzed', description: 'software company', concepturi: 'http://www.wikidata.org/entity/Q1' },
      { label: 'Elizabeth', description: 'name', concepturi: 'http://www.wikidata.org/entity/Q2' },
    ] } } });
    const [r] = await wikidata.run('Elzed Labs', ctx(fetch));
    expect(r).toMatchObject({ status: 'found', hits: [{ title: 'Elzed', detail: 'software company', url: 'http://www.wikidata.org/entity/Q1' }] });
  });
});

describe('Wiktionary', () => {
  it('shows what each word means and in which languages, without HTML', async () => {
    const fetch = fakeFetch({ 'https://en.wiktionary.org/api/rest_v1/page/definition/sowa': { body: {
      pl: [{ language: 'Polish', partOfSpeech: 'Noun', definitions: [{ definition: '<a href="/wiki/owl">owl</a> (bird)' }] }],
    } } });
    const [r] = await wiktionary.run('Sowa Software', ctx(fetch));
    expect(r).toMatchObject({ source: 'Wiktionary', target: 'sowa', status: 'found' });
    expect(r?.hits[0]).toEqual({ title: 'Polish', detail: 'Noun: owl (bird)', url: 'https://en.wiktionary.org/wiki/sowa' });
  });
  it('reports none when the word is not in the dictionary', async () => {
    const [r] = await wiktionary.run('Elzed', ctx(fakeFetch({ 'https://en.wiktionary.org/': { status: 404 } })));
    expect(r?.status).toBe('none');
  });
});
