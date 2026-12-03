import { describe, expect, it } from 'vitest';
import {
  calculateShanten,
  calculateUkeireMetrics,
} from '../agent/features';
import {
  allCards,
  cardEq,
  cardKey,
  cardsToCountMap,
  type Card,
} from '../types/card';

const UNIQUE_TILES = allCards().filter((card, index, cards) => (
  cards.findIndex(candidate => cardEq(candidate, card)) === index
));

describe('有效进张优化', () => {
  it('直接计算摸牌后向听与旧版摸牌再枚举弃牌保持一致', () => {
    const random = seededRandom(0x51a7e123);
    let checked = 0;

    for (let fixture = 0; fixture < 300; fixture += 1) {
      const meldCount = fixture % 4;
      const hand = randomHand(13 - meldCount * 3, random);
      const shanten = calculateShanten(hand, meldCount);
      if (shanten <= 0) continue;
      const visibleCounts = cardsToCountMap(hand);

      expect(calculateUkeireMetrics(hand, meldCount, shanten, visibleCounts)).toEqual(
        legacyUkeireMetrics(hand, meldCount, shanten, visibleCounts),
      );
      checked += 1;
    }

    expect(checked).toBeGreaterThan(250);
  });
});

function legacyUkeireMetrics(
  hand: Card[],
  meldCount: number,
  currentShanten: number,
  visibleCounts: Map<string, number>,
): { kinds: number; remaining: number } {
  let kinds = 0;
  let remaining = 0;
  for (const draw of UNIQUE_TILES) {
    const left = Math.max(0, 4 - (visibleCounts.get(cardKey(draw)) ?? 0));
    if (left <= 0) continue;
    const drawn = [...hand, draw];
    const uniqueDiscards = [...new Map(drawn.map(card => [cardKey(card), card])).values()];
    const improves = uniqueDiscards.some(discard => (
      calculateShanten(removeOne(drawn, discard), meldCount) < currentShanten
    ));
    if (improves) {
      kinds += 1;
      remaining += left;
    }
  }
  return { kinds, remaining };
}

function removeOne(cards: Card[], target: Card): Card[] {
  const index = cards.findIndex(card => cardEq(card, target));
  return [...cards.slice(0, index), ...cards.slice(index + 1)];
}

function randomHand(size: number, random: () => number): Card[] {
  const wall = allCards();
  const hand: Card[] = [];
  while (hand.length < size) {
    const index = Math.floor(random() * wall.length);
    hand.push(wall[index]);
    wall.splice(index, 1);
  }
  return hand;
}

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}
