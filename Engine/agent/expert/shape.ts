import type { Card } from '../../types/card';

export const tiles: Card[] = (['wan', 'tiao', 'tong'] as const).flatMap(suit =>
  Array.from({ length: 9 }, (_, i) => ({ suit, rank: i + 1 })));
export const tileId = (card: Card) =>
  (card.suit === 'wan' ? 0 : card.suit === 'tiao' ? 9 : 18) + card.rank - 1;

export function countsOf(cards: readonly Card[]): number[] {
  const counts = Array<number>(27).fill(0);
  for (const card of cards) counts[tileId(card)]++;
  return counts;
}

export function cardsOf(counts: number[]): Card[] {
  const cards: Card[] = [];
  for (let i = 0; i < 27; i++) {
    for (let n = 0; n < counts[i]; n++) cards.push(tiles[i]);
  }
  return cards;
}

// 一门以九位五进制编码。缓存仅依赖牌数，不保留玩家或对局信息。
// 每个拆法为 16 * 面子 + 8 * 将 + 搭子。相同面子、将数只留最多搭子。
const powers = Array.from({ length: 9 }, (_, i) => 5 ** i);
const memo = new Map<number, number[]>([[0, [0]]]);

function shapes(key: number): number[] {
  const cached = memo.get(key);
  if (cached) return cached;
  let i = 0;
  while (Math.floor(key / powers[i]) % 5 === 0) i++;
  const unit = powers[i];
  const count = Math.floor(key / unit) % 5;
  const adjacent = i < 8 && Math.floor(key / powers[i + 1]) % 5 > 0;
  const gap = i < 7 && Math.floor(key / powers[i + 2]) % 5 > 0;
  const max = Array<number>(10).fill(-1);
  function take(rest: number, add: number) {
    for (const s of shapes(rest)) {
      if (add === 8 && (s & 8)) continue;
      const next = s + add;
      const index = next >> 3;
      max[index] = Math.max(max[index], next & 7);
    }
  }
  take(key - unit, 0);
  if (count >= 3) take(key - unit * 3, 16);
  if (count >= 2) {
    take(key - unit * 2, 8);
    take(key - unit * 2, 1);
  }
  if (adjacent) take(key - unit * 6, 1);
  if (gap) take(key - unit * 26, 1);
  if (adjacent && gap) take(key - unit * 31, 16);

  const options: number[] = [];
  for (let pair = 0; pair <= 1; pair++) {
    let best = -1;
    for (let m = 4; m >= 0; m--) {
      const t = max[m * 2 + pair];
      if (t < 0 || 2 * m + t <= best) continue;
      best = 2 * m + t;
      options.push(16 * m + 8 * pair + t);
    }
  }
  if (memo.size >= 65536) {
    memo.clear();
    memo.set(0, [0]);
  }
  memo.set(key, options);
  return options;
}

function suitKey(counts: number[], start: number) {
  let key = 0;
  for (let i = start + 8; i >= start; i--) key = 5 * key + counts[i];
  return key;
}

export interface ShapeRules {
  fixed: number;
  // 恰有一碰、无杠且开地龙时记录碰牌，否则为 -1。
  dragon: number;
  fixedSuits: number;
  missingSuit: boolean;
}

export function distance(counts: number[], rule: ShapeRules): number {
  const a = shapes(suitKey(counts, 0));
  const b = shapes(suitKey(counts, 9));
  const c = shapes(suitKey(counts, 18));
  let best = 8;
  for (const x of a) for (const y of b) {
    if (x & y & 8) continue;
    for (const z of c) {
      if ((x | y) & z & 8) continue;
      const melds = rule.fixed + (x >> 4) + (y >> 4) + (z >> 4);
      const pair = ((x | y | z) & 8) >> 3;
      const partial = Math.min(4 - melds, (x & 7) + (y & 7) + (z & 7));
      best = Math.min(best, 8 - 2 * melds - pair - partial);
    }
  }
  if (!rule.fixed || rule.dragon >= 0) {
    let pairs = 0;
    for (let i = 0; i < 27; i++) pairs += counts[i] >> 1;
    // 四张同牌可作两对。地龙必须最后摸到或接到碰区的第四张。
    best = Math.min(best, rule.fixed ? 5 - pairs : 6 - pairs);
  }
  if (rule.missingSuit) {
    let min = 14, total = 0;
    for (let s = 0; s < 3; s++) {
      let n = 0;
      for (let i = s * 9; i < s * 9 + 9; i++) n += counts[i];
      total += n;
      if (!(rule.fixedSuits & (1 << s))) min = Math.min(min, n);
    }
    best = Math.max(best, min - (total % 3 === 2 ? 1 : 0));
  }
  return best;
}
