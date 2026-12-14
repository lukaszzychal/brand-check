import { describe, it, expect } from 'vitest';
import { renderReport, verdict, type NameResult } from '../src/report.ts';

const clean: NameResult = {
  name: 'Elzed Labs',
  domains: [{ domain: 'elzedlabs.com', status: 'available' }],
  findings: [],
  trademarksChecked: true,
  checks: [],
  manual: [],
};
const mark = { id: '1', name: 'Elzed', office: 'EM', status: 'registered' as const, classes: [9] };

describe('verdict', () => {
  it('is clear only when trademarks were checked, nothing conflicts and a domain is free', () => {
    expect(verdict(clean)).toBe('clear');
    expect(verdict({ ...clean, trademarksChecked: false })).toBe('unchecked');
    expect(verdict({ ...clean, domains: [{ domain: 'elzedlabs.com', status: 'taken' }] })).toBe('no-domain');
  });

  it('a conflict beats everything else', () => {
    expect(verdict({ ...clean, findings: [{ risk: 'conflict', score: 1, sharedClasses: [9], record: mark }] })).toBe('conflict');
  });

  it('asks for review when a similar app or active company exists', () => {
    const app = { source: 'App Store', category: 'app' as const, target: 'Elzed', status: 'found' as const, hits: [{ title: 'Elzed' }] };
    expect(verdict({ ...clean, checks: [app] })).toBe('review');
    const mention = { ...app, source: 'Hacker News', category: 'mention' as const };
    expect(verdict({ ...clean, checks: [mention] })).toBe('clear');
  });
});

describe('renderReport', () => {
  it('renders a summary, a disclaimer and one section per name', () => {
    const md = renderReport([clean], { classes: [9, 42], date: '2026-12-13' });
    expect(md).toContain('# Brand check 2026-12-13');
    expect(md).toContain('| Elzed Labs | clear | elzedlabs.com | - |');
    expect(md).toContain('elzedlabs.com: available');
    expect(md).toMatch(/not legal advice/i);
  });

  it('says why trademarks were not checked', () => {
    const md = renderReport([{ ...clean, trademarksChecked: false, trademarkNote: 'your EUIPO app is not subscribed' }], { classes: [9], date: 'd' });
    expect(md).toContain('Not checked: your EUIPO app is not subscribed.');
  });

  it('shows handles in a table and search results as linked lists', () => {
    const md = renderReport([{
      ...clean,
      checks: [
        { source: 'GitHub', category: 'handle', target: 'elzed', status: 'taken', hits: [{ title: 'elzed', url: 'https://github.com/elzed' }] },
        { source: 'npm', category: 'package', target: 'elzed', status: 'free', hits: [] },
        { source: 'App Store', category: 'app', target: 'Elzed', status: 'found', hits: [{ title: 'Elzed Notes', detail: 'Seller · iOS', url: 'https://apps.apple.com/app/1' }] },
        { source: 'USPTO', category: 'trademark', target: 'Elzed', status: 'skipped', hits: [], note: 'needs USPTO_API_KEY' },
      ],
      manual: [{ label: 'Google Play', url: 'https://play.google.com/store/search?q=Elzed&c=apps' }],
    }], { classes: [9], date: 'd' });
    expect(md).toContain('| Elzed Labs | review | elzedlabs.com | GitHub elzed |');
    expect(md).toContain('| GitHub | [elzed](https://github.com/elzed) | taken |');
    expect(md).toContain('| npm | elzed | free |');
    expect(md).toContain('- **App Store** (Elzed): found');
    expect(md).toContain('  - [Elzed Notes](https://apps.apple.com/app/1): Seller · iOS');
    expect(md).toContain('- **USPTO**: skipped, needs USPTO\\_API\\_KEY');
    expect(md).toContain('- [ ] [Google Play](https://play.google.com/store/search?q=Elzed&c=apps)');
  });

  it('shows at most ten hits per source and says how many more there are', () => {
    const hits = Array.from({ length: 13 }, (_, i) => ({ title: `App ${i}` }));
    const md = renderReport([{ ...clean, checks: [{ source: 'App Store', category: 'app', target: 'X', status: 'found', hits }] }], { classes: [9], date: 'd' });
    expect(md).toContain('  - App 9');
    expect(md).not.toContain('  - App 10');
    expect(md).toContain('  - and 3 more');
  });

  it('neutralises Markdown and odd links coming from registry data', () => {
    const md = renderReport([{
      ...clean,
      findings: [{ risk: 'review', score: 0.9, sharedClasses: [], record: { ...mark, name: 'A|B', office: 'PL', classes: [11], owner: 'X | Y' } }],
      checks: [{ source: 'Wikidata', category: 'mention', target: 'E', status: 'found', hits: [{ title: '[click](javascript:alert(1))', url: 'javascript:alert(1)' }] }],
    }], { classes: [9], date: 'd' });
    expect(md).toContain('A\\|B');
    expect(md).toContain('X \\| Y');
    expect(md).not.toContain('](javascript:');
    expect(md).toContain('\\[click\\]');
  });
});
