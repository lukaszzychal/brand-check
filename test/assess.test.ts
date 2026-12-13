import { describe, it, expect } from 'vitest';
import { assess } from '../src/trademarks/assess.ts';
import type { TrademarkRecord } from '../src/trademarks/registry.ts';

const mark = (over: Partial<TrademarkRecord>): TrademarkRecord => ({
  id: '1', name: 'X', office: 'EM', status: 'registered', classes: [9], ...over,
});

describe('assess', () => {
  it('flags a live look-alike in one of my classes as a conflict', () => {
    const [f] = assess('Elzed', [mark({ name: 'ELSED', classes: [9, 42] })], [9, 42]);
    expect(f).toMatchObject({ risk: 'conflict', sharedClasses: [9, 42] });
  });

  it('only asks for review when the look-alike is in other classes', () => {
    const [f] = assess('Elzed', [mark({ name: 'Elzed', classes: [11] })], [9, 42]);
    expect(f?.risk).toBe('review');
  });

  it('ignores dead marks and unrelated names', () => {
    const found = assess('Elzed', [
      mark({ name: 'Elzed', status: 'expired' }),
      mark({ name: 'Elzed', status: 'refused' }),
      mark({ name: 'Microsoft' }),
    ], [9]);
    expect(found).toEqual([]);
  });

  it('treats a pending application as live', () => {
    expect(assess('Elzed', [mark({ name: 'Elzed', status: 'filed' })], [9])[0]?.risk).toBe('conflict');
  });

  it('lists conflicts first, then by similarity', () => {
    const found = assess('Elzed', [
      mark({ id: 'a', name: 'Elzed', classes: [11] }),
      mark({ id: 'b', name: 'Elsed', classes: [9] }),
      mark({ id: 'c', name: 'Elzed', classes: [9] }),
    ], [9]);
    expect(found.map((f) => f.record.id)).toEqual(['c', 'b', 'a']);
  });

  it('keeps one finding per record when several spellings return it', () => {
    const r = mark({ id: 'dup', name: 'Elzed' });
    expect(assess('Elzed', [r, { ...r }], [9])).toHaveLength(1);
  });
});

describe('assess with generic words', () => {
  it('judges "Elzed Labs" by its distinctive part', () => {
    expect(assess('Elzed Labs', [mark({ name: 'ELZED' })], [9])[0]?.risk).toBe('conflict');
  });
});
