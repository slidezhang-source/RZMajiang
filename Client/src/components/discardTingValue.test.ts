import { expect, it } from 'vitest';
import { allCards, cardKey, type Card } from '@engine/types/card';
import { getDiscardTingHints, type TingHint } from './tingHints';
import { rankDiscardTingCandidates as rank } from './discardTingValue';

// Deterministic ranking inputs after wait scoring. No melds, wallRemaining=54,
// default scoring/chicken rules. Wait copies visible = 4 - remaining.
// Risks are injected so changes to the Agent cannot rewrite the EV oracle.
function hint(...pairs: [number, number][]): TingHint {
  return {
    waits: pairs.map(([score, remaining], i) => ({
      card: { suit: 'tong', rank: i + 1 }, score, remaining, normalDianPaoEligible: true,
    })),
    totalRemaining: pairs.reduce((sum, [, remaining]) => sum + remaining, 0),
  };
}
const a = new Map([
  ['w5', hint([2, 1], [6, 3])],
  ['w8', hint([3, 2])],
  ['T2', hint([4, 0], [7, 0])],
]);

it('TC-TINGEV-01 weighted and exhausted waits, fixed risk and normalized EV', () => {
  const result = rank(a, c => c.rank === 5 ? 0.1 : c.rank === 8 ? 0.5 : 0.9);
  expect(result.bestKey).toBe('w5');
  const expected = [[5, 4, 0.1, 0.55], [3, 2, 0.5, 0.05], [7, 0, 0.9, 0.3]];
  result.values.forEach(({ avgScore, totalRemaining, danger, ev }, i) => {
    [avgScore, totalRemaining, danger, ev].forEach((n, j) => expect(n).toBeCloseTo(expected[i][j], 6));
  });
});

it('TC-TINGEV-02 single candidate', () => {
  const result = rank(new Map([['T2', hint([1, 3])]]), () => 0);
  expect(result.bestKey).toBe('T2');
  expect(result.values[0].ev).toBeCloseTo(0.3, 6);
});

const tied = new Map([['w8', hint([2, 2])], ['w5', hint([2, 2])]]);
it('TC-TINGEV-03 stable leftmost tie', () => {
  const result = rank(tied, () => 0);
  expect(result.bestKey).toBe('w8');
  for (const v of result.values) expect(v.ev).toBeCloseTo(0.3, 6);
});

it('TC-TINGEV-04 safer discard wins at equal score and count', () => {
  expect(rank(tied, card => card.rank / 10).bestKey).toBe('w5');
});
it('TC-TINGEV-05 empty candidates', () => {
  expect(rank(new Map(), () => 0)).toEqual({ bestKey: null, values: [] });
});
it('TC-TINGEV-06 100 runs on 14 distinct candidates', () => {
  const hints = new Map(allCards().filter((_, i) => i % 4 === 0).slice(0, 14)
    .map(c => [cardKey(c), hint([2, 3])]));
  const timings = Array.from({ length: 100 }, () => {
    const start = performance.now();
    rank(hints, card => card.rank / 10);
    return performance.now() - start;
  }).sort((x, y) => x - y);
  expect((timings[49] + timings[50]) / 2).toBeLessThanOrEqual(50);
});

it('replays opening seed 13175 with default rules, no exposed melds/discards, wall 55', () => {
  const cards = (suit: Card['suit'], ranks: number[]): Card[] => ranks.map(rank => ({ suit, rank }));
  const hand = [...cards('wan', [1,2,3,5,6,7,8]), ...cards('tiao', [5,6,7,7,8,9]), ...cards('tong', [2])];
  const hints = getDiscardTingHints(hand, 0, hand);
  expect([...hints.keys()]).toEqual(['w5', 'w8', 'T2']);
  expect([...hints.values()].map(h => h.totalRemaining)).toEqual([3, 3, 6]);
  expect(rank(hints, () => 0).bestKey).toBe('T2');
});
