import { keyToCard } from '@engine/core/rules';
import type { Card } from '@engine/types/card';
import type { TingHint } from './tingHints';

export interface DiscardTingValue {
  key: string;
  discard: Card;
  avgScore: number;
  totalRemaining: number;
  danger: number;
  ev: number;
}

const WEIGHTS = { score: 0.5, waits: 0.3, risk: 0.2 } as const;
const EPSILON = 1e-9;

function normalizer(numbers: number[]) {
  const min = Math.min(...numbers);
  const range = Math.max(...numbers) - min;
  return (value: number) => range <= EPSILON ? 0.5 : (value - min) / range;
}

export function rankDiscardTingCandidates(hints: ReadonlyMap<string, TingHint>, dangerOf: (card: Card) => number) {
  const values: DiscardTingValue[] = Array.from(hints, ([key, { waits }]) => {
    const discard = keyToCard(key);
    if (!discard) throw new Error(`Invalid discard key: ${key}`);
    const totalRemaining = waits.reduce((sum, w) => sum + w.remaining, 0);
    const avgScore = totalRemaining
      ? waits.reduce((sum, w) => sum + w.score * w.remaining, 0) / totalRemaining
      : Math.max(0, ...waits.map(w => w.score));
    return { key, discard, avgScore, totalRemaining, danger: dangerOf(discard), ev: 0 };
  });
  const score = normalizer(values.map(v => v.avgScore));
  const waits = normalizer(values.map(v => v.totalRemaining));
  const risk = normalizer(values.map(v => v.danger));
  for (const v of values) {
    v.ev = WEIGHTS.score * score(v.avgScore) + WEIGHTS.waits * waits(v.totalRemaining) - WEIGHTS.risk * risk(v.danger);
  }
  const max = Math.max(...values.map(v => v.ev));
  return { values, bestKey: values.find(v => max - v.ev < EPSILON)?.key ?? null };
}
