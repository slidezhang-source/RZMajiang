/**
 * 牌桌模块 - 牌墙、发牌、摸牌
 */

import { allCards, cardKey, type Card, type Suit, cardSort } from '../types/card';
import type { DealStep, PlayerState, PlayerId } from '../types/game';

export type RandomSource = () => number;

/** Mulberry32：输入相同 uint32 种子时产生完全一致的随机序列。 */
export function createSeededRandom(seed: number): RandomSource {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher-Yates 洗牌 */
export function shuffle<T>(arr: T[], random: RandomSource = Math.random): T[] {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * 创建牌墙（108张洗乱）
 */
export function createWall(allCards: Card[], random: RandomSource = Math.random): Card[] {
  return shuffle(allCards, random);
}

/** 固定牌墙必须仍是完整的 108 张麻将牌，否则开局自动降级为洗牌。 */
export function isCompleteWall(cards: readonly Card[], suits: readonly Suit[] = ['wan', 'tiao', 'tong']): boolean {
  if (cards.length !== suits.length * 36) return false;
  const expected = new Map<string, number>();
  const actual = new Map<string, number>();
  for (const card of allCards().filter(c => suits.includes(c.suit))) expected.set(cardKey(card), (expected.get(cardKey(card)) ?? 0) + 1);
  for (const card of cards) actual.set(cardKey(card), (actual.get(cardKey(card)) ?? 0) + 1);
  return [...expected].every(([key, count]) => actual.get(key) === count);
}

/**
 * 发牌
 * 庄家14张，其余13张
 */
export function deal(
  wall: Card[],
  dealer: PlayerId,
  order: PlayerId[] = [0, 1, 2, 3],
): { hands: Record<PlayerId, Card[]>; remaining: Card[]; steps: DealStep[] } {
  const remaining = [...wall];
  const hands: Record<PlayerId, Card[]> = { 0: [], 1: [], 2: [], 3: [] };
  const steps: DealStep[] = [];

  // 逆时针发牌（从庄家开始）

  const startIdx = order.indexOf(dealer);

  // 发3轮，每轮每人1张，共12张
  for (let round = 0; round < 3; round++) {
    for (let i = 0; i < order.length; i++) {
      const playerIdx = order[(startIdx + i) % order.length];
      const cards: Card[] = [];
      for (let j = 0; j < 4; j++) {
        // 每次摸4张（模拟实际发牌习惯）
        const card = remaining.pop()!;
        hands[playerIdx].push(card);
        cards.push({ ...card });
      }
      steps.push({ playerId: playerIdx, cards });
    }
  }

  // 发完12张后，每人再发1张（共13张）
  for (let i = 0; i < order.length; i++) {
    const playerIdx = order[(startIdx + i) % order.length];
    const card = remaining.pop()!;
    hands[playerIdx].push(card);
    steps.push({ playerId: playerIdx, cards: [{ ...card }] });
  }

  // 庄家再发1张（14张）
  const dealerCard = remaining.pop()!;
  hands[dealer].push(dealerCard);
  steps.push({ playerId: dealer, cards: [{ ...dealerCard }] });

  // 排序
  for (const id of [0, 1, 2, 3] as PlayerId[]) {
    hands[id] = cardSort(hands[id]);
  }

  return { hands, remaining, steps };
}

/** 从牌墙摸一张 */
export function draw(wall: Card[]): { card: Card; remaining: Card[] } | null {
  if (wall.length === 0) return null;
  const remaining = [...wall];
  const card = remaining.pop()!;
  return { card, remaining };
}

/** 杠后从牌墙尾补摸 */
export function replaceDraw(wall: Card[]): { card: Card; remaining: Card[] } | null {
  if (wall.length === 0) return null;
  const remaining = [...wall];
  const card = remaining.shift()!;
  return { card, remaining };
}

/**
 * 翻牌鸡用：从牌墙取一张用于翻鸡
 */
export function flipForJi(wall: Card[]): { card: Card; remaining: Card[] } | null {
  if (wall.length === 0) return null;
  const remaining = [...wall];
  const card = remaining.pop()!;
  return { card, remaining };
}

/** 创建初始玩家状态 */
export function createPlayer(id: PlayerId): PlayerState {
  return {
    id,
    hand: [],
    pengArea: [],
    gangArea: [],
    discardHistory: [],
    isTing: false,
    isBaoTing: false,
    hasBaoTing: false,
  };
}
