import { describe, it, expect } from 'vitest';
import { normalize, spellings, levenshtein, phoneticKey, similarity } from '../src/names/similarity.ts';

describe('normalize', () => {
  it('lowercases and drops everything but letters and digits, folding accents', () => {
    expect(normalize('Off-Hours Software!')).toBe('offhourssoftware');
    expect(normalize('Łukasz Żychal')).toBe('lukaszzychal');
  });
});

describe('spellings', () => {
  it('offers the joined, spaced and hyphenated forms a registry might hold', () => {
    expect(spellings('Off Hours')).toEqual(['offhours', 'off hours', 'off-hours']);
  });
  it('gives a single form for a one-word name', () => {
    expect(spellings('Elzed')).toEqual(['elzed']);
  });
});

describe('levenshtein', () => {
  it('counts single-character edits', () => {
    expect(levenshtein('elzed', 'elzed')).toBe(0);
    expect(levenshtein('elzed', 'elsed')).toBe(1);
    expect(levenshtein('kitten', 'sitting')).toBe(3);
    expect(levenshtein('', 'abc')).toBe(3);
  });
});

describe('phoneticKey', () => {
  it('maps names that sound the same to the same key', () => {
    expect(phoneticKey('Elzed')).toBe(phoneticKey('Elsed'));
    expect(phoneticKey('Fonix')).toBe(phoneticKey('Phonics'));
    expect(phoneticKey('Kwik')).toBe(phoneticKey('Quick'));
  });
  it('keeps clearly different names apart', () => {
    expect(phoneticKey('Elzed')).not.toBe(phoneticKey('Offhours'));
  });
});

describe('similarity', () => {
  it('is 1 for the same name in any spelling', () => {
    expect(similarity('Off Hours', 'OFF-HOURS')).toBe(1);
  });
  it('is high for a one-letter difference and for sound-alikes', () => {
    expect(similarity('Elzed', 'Elsed')).toBeGreaterThanOrEqual(0.8);
    expect(similarity('Quick', 'Kwik')).toBeGreaterThanOrEqual(0.8);
  });
  it('is low for unrelated names', () => {
    expect(similarity('Elzed', 'Microsoft')).toBeLessThan(0.4);
  });
  it('notices the candidate contained in a longer mark', () => {
    expect(similarity('Elzed', 'Elzed Systems')).toBeGreaterThanOrEqual(0.8);
  });
});
