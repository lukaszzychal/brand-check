import { normalize, similarity } from '../names/similarity.ts';
import type { TrademarkRecord, TrademarkStatus } from './registry.ts';

export type Risk = 'conflict' | 'review';

export interface Finding {
  record: TrademarkRecord;
  score: number;
  risk: Risk;
  sharedClasses: number[];
}

/** Below this a mark is not worth showing. Tuned on the tests: one letter off in 5 letters scores 0.8. */
export const LOOK_ALIKE = 0.8;

// 'other' counts as live: an unknown status is safer to show than to hide.
const DEAD: TrademarkStatus[] = ['expired', 'refused', 'withdrawn'];

// Words examiners treat as descriptive; "Elzed Labs" is judged mostly by "Elzed".
const GENERIC = new Set(['labs', 'lab', 'studio', 'studios', 'software', 'apps', 'app', 'hq', 'co', 'inc', 'the']);

export function distinctivePart(name: string): string {
  const kept = name.split(/\s+/).filter((w) => !GENERIC.has(normalize(w)));
  return kept.length > 0 ? kept.join(' ') : name;
}

export function assess(candidate: string, records: TrademarkRecord[], myClasses: number[]): Finding[] {
  const forms = [...new Set([candidate, distinctivePart(candidate)])];
  const seen = new Set<string>();
  const findings: Finding[] = [];
  for (const record of records) {
    const key = `${record.office}:${record.id}`;
    if (seen.has(key) || DEAD.includes(record.status)) continue;
    seen.add(key);
    const score = Math.max(...forms.map((f) => similarity(f, record.name)));
    if (score < LOOK_ALIKE) continue;
    const sharedClasses = record.classes.filter((c) => myClasses.includes(c));
    findings.push({ record, score, sharedClasses, risk: sharedClasses.length > 0 ? 'conflict' : 'review' });
  }
  return findings.sort((a, b) => Number(b.risk === 'conflict') - Number(a.risk === 'conflict') || b.score - a.score);
}
