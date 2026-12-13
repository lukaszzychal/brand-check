// How alike two brand names are, the way an examiner would look at them: spelling, sound and one name hiding in another.

/** Lowercase letters and digits only, accents folded (Ł counts as L). */
export function normalize(name: string): string {
  return name
    .replace(/ł/g, 'l').replace(/Ł/g, 'L')
    .normalize('NFKD').replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

const words = (name: string): string[] => name.toLowerCase().split(/[^\p{L}\p{N}]+/u).map(normalize).filter(Boolean);

/** Forms a registry may store the same name under: joined, spaced, hyphenated. */
export function spellings(name: string): string[] {
  const parts = words(name);
  if (parts.length <= 1) return [parts.join('')];
  return [parts.join(''), parts.join(' '), parts.join('-')];
}

export function levenshtein(a: string, b: string): number {
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      current[j] = Math.min(previous[j]! + 1, current[j - 1]! + 1, previous[j - 1]! + cost);
    }
    previous = current;
  }
  return previous[b.length]!;
}

// Order matters: digraphs before the single letters they contain.
const SOUNDS: Array<[RegExp, string]> = [
  [/ph/g, 'f'], [/qu/g, 'kw'], [/ck/g, 'k'], [/q/g, 'k'], [/c/g, 'k'], [/x/g, 'ks'],
  [/w/g, 'v'], [/z/g, 's'], [/y/g, 'i'],
];

/** A rough sound key: similar consonant skeleton means the names may be confused when spoken. */
export function phoneticKey(name: string): string {
  let key = normalize(name);
  for (const [pattern, sound] of SOUNDS) key = key.replace(pattern, sound);
  key = key.replace(/(.)\1+/g, '$1');
  return key.slice(0, 1) + key.slice(1).replace(/[aeiou]/g, '');
}

const SOUND_ALIKE = 0.9;
const CONTAINED = 0.85;
const MIN_CONTAINED_LENGTH = 4;

/** 0 (unrelated) to 1 (same name). */
export function similarity(a: string, b: string): number {
  const x = normalize(a);
  const y = normalize(b);
  if (!x || !y) return 0;
  if (x === y) return 1;
  const scores = [1 - levenshtein(x, y) / Math.max(x.length, y.length)];
  if (phoneticKey(x) === phoneticKey(y)) scores.push(SOUND_ALIKE);
  const [short, long] = x.length <= y.length ? [x, y] : [y, x];
  if (short.length >= MIN_CONTAINED_LENGTH && long.includes(short)) scores.push(CONTAINED);
  return Math.max(...scores);
}
