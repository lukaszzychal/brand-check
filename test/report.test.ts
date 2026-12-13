import { describe, it, expect } from 'vitest';
import { renderReport, verdict, type NameResult } from '../src/report.ts';

const clean: NameResult = { name: 'Elzed Labs', domains: [{ domain: 'elzedlabs.com', status: 'available' }], findings: [], trademarksChecked: true };

describe('verdict', () => {
  it('is clear only when trademarks were checked, nothing conflicts and a domain is free', () => {
    expect(verdict(clean)).toBe('clear');
    expect(verdict({ ...clean, trademarksChecked: false })).toBe('unchecked');
    expect(verdict({ ...clean, domains: [{ domain: 'elzedlabs.com', status: 'taken' }] })).toBe('no-domain');
  });
  it('a conflict beats everything else', () => {
    const conflict = { ...clean, findings: [{ risk: 'conflict' as const, score: 1, sharedClasses: [9], record: { id: '1', name: 'Elzed', office: 'EM', status: 'registered' as const, classes: [9] } }] };
    expect(verdict(conflict)).toBe('conflict');
  });
});

describe('renderReport', () => {
  it('renders a Markdown summary with a disclaimer and one section per name', () => {
    const md = renderReport([clean], { classes: [9, 42], date: '2026-12-13' });
    expect(md).toContain('# Brand check 2026-12-13');
    expect(md).toContain('| Elzed Labs | clear |');
    expect(md).toContain('elzedlabs.com: available');
    expect(md).toMatch(/not legal advice/i);
  });

  it('escapes pipes coming from registry data so the table stays intact', () => {
    const r: NameResult = { ...clean, findings: [{ risk: 'review', score: 0.9, sharedClasses: [], record: { id: '1', name: 'A|B', office: 'PL', status: 'registered' as const, classes: [11], owner: 'X | Y' } }] };
    const md = renderReport([r], { classes: [9], date: 'd' });
    expect(md).toContain('A\\|B');
    expect(md).toContain('X \\| Y');
  });
});
