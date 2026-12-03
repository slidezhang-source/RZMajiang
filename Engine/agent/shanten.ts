import type { Card } from '../types/card';

const CACHE_LIMIT = 32_768;
const RANK_WEIGHTS = Array.from({ length: 9 }, (_, rank) => 16 ** rank);
const SUIT_INDEX = { wan: 0, tiao: 1, tong: 2 } as const;
const configurationsBySuit = new Map<number, number[]>();

// Each entry is indexed by completed meld count and whether a pair is reserved.
// For each index only the maximum number of incomplete melds matters.
function configurations(counts: number[], key: number): number[] {
  const cached = configurationsBySuit.get(key);
  if (cached) return cached;

  const bestTaatsu = Array<number>(10).fill(-1);
  function search(rank: number, melds: number, pair: number, taatsu: number): void {
    while (rank < 9 && counts[rank] === 0) rank += 1;
    if (rank === 9) {
      const index = melds * 2 + pair;
      bestTaatsu[index] = Math.max(bestTaatsu[index], taatsu);
      return;
    }

    if (counts[rank] >= 3 && melds < 4) {
      counts[rank] -= 3;
      search(rank, melds + 1, pair, taatsu);
      counts[rank] += 3;
    }
    if (rank <= 6 && counts[rank + 1] && counts[rank + 2] && melds < 4) {
      counts[rank] -= 1;
      counts[rank + 1] -= 1;
      counts[rank + 2] -= 1;
      search(rank, melds + 1, pair, taatsu);
      counts[rank] += 1;
      counts[rank + 1] += 1;
      counts[rank + 2] += 1;
    }
    if (counts[rank] >= 2) {
      counts[rank] -= 2;
      if (!pair) search(rank, melds, 1, taatsu);
      if (taatsu < 4) search(rank, melds, pair, taatsu + 1);
      counts[rank] += 2;
    }
    counts[rank] -= 1;
    if (taatsu < 4) {
      for (let next = rank + 1; next <= Math.min(rank + 2, 8); next += 1) {
        if (!counts[next]) continue;
        counts[next] -= 1;
        search(rank, melds, pair, taatsu + 1);
        counts[next] += 1;
      }
    }
    search(rank, melds, pair, taatsu);
    counts[rank] += 1;
  }

  search(0, 0, 0, 0);
  const options: number[] = [];
  bestTaatsu.forEach((taatsu, index) => {
    // Pack melds and reserved pair above the three bits used by taatsu.
    if (taatsu >= 0) options.push((index << 3) | taatsu);
  });
  if (configurationsBySuit.size >= CACHE_LIMIT) configurationsBySuit.clear();
  configurationsBySuit.set(key, options);
  return options;
}

export function calculateShanten(cards: Card[], meldCount: number): number {
  const counts = [Array<number>(9).fill(0), Array<number>(9).fill(0), Array<number>(9).fill(0)];
  const keys = [0, 0, 0];
  let distinct = 0;
  let pairs = 0;
  for (const card of cards) {
    const suit = SUIT_INDEX[card.suit];
    const rank = card.rank - 1;
    const count = ++counts[suit][rank];
    if (count === 1) distinct += 1;
    if (count === 2) pairs += 1;
    keys[suit] += RANK_WEIGHTS[rank];
  }

  let best = meldCount > 0 ? 8 : 6 - pairs + Math.max(0, 7 - distinct);
  const wan = configurations(counts[0], keys[0]);
  const tiao = configurations(counts[1], keys[1]);
  const tong = configurations(counts[2], keys[2]);
  for (const first of wan) {
    for (const second of tiao) {
      const pairCount = ((first >> 3) & 1) + ((second >> 3) & 1);
      const melds = meldCount + (first >> 4) + (second >> 4);
      if (melds > 4 || pairCount > 1) continue;
      for (const third of tong) {
        const totalMelds = melds + (third >> 4);
        const totalPairs = pairCount + ((third >> 3) & 1);
        if (totalMelds > 4 || totalPairs > 1) continue;
        const taatsu = Math.min(4 - totalMelds, (first & 7) + (second & 7) + (third & 7));
        best = Math.min(best, 8 - totalMelds * 2 - taatsu - totalPairs);
      }
    }
  }
  return Math.max(-1, best);
}
