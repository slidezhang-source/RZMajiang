/**
 * 牌定义
 * 108张：万(wan) / 条(tiao) / 筒(tong) 各1-9 × 4
 */

export type Suit = 'wan' | 'tiao' | 'tong';

export interface Card {
  suit: Suit;
  rank: number; // 1-9
}

// 常鸡
export const YI_JI: Card = { suit: 'tiao', rank: 1 };
export const BA_TONG: Card = { suit: 'tong', rank: 8 };
export const CHANG_JI: Card[] = [YI_JI, BA_TONG];

/** 判断两张牌是否相等 */
export function cardEq(a: Card, b: Card): boolean {
  return a.suit === b.suit && a.rank === b.rank;
}

/** 判断是否是常鸡 */
export function isChangJi(card: Card, changJiCards: readonly Card[] = CHANG_JI): boolean {
  return changJiCards.some(c => cardEq(c, card));
}

/** 花色顺序 */
const SUIT_ORDER: Record<Suit, number> = { wan: 0, tiao: 1, tong: 2 };

/** 排序：万→条→筒，同花色按点数升序 */
export function cardSort(cards: Card[]): Card[] {
  return [...cards].sort((a, b) => {
    const suitDiff = SUIT_ORDER[a.suit] - SUIT_ORDER[b.suit];
    if (suitDiff !== 0) return suitDiff;
    return a.rank - b.rank;
  });
}

/** 牌的字符串表示，用于Map key */
export function cardKey(card: Card): string {
  const suitNames: Record<Suit, string> = { wan: 'w', tiao: 't', tong: 'T' };
  return `${suitNames[card.suit]}${card.rank}`;
}

/** 牌的可读名称 */
export function cardName(card: Card): string {
  const suitNames: Record<Suit, string> = { wan: '万', tiao: '条', tong: '筒' };
  const rankNames = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  return `${rankNames[card.rank]}${suitNames[card.suit]}`;
}

/** 统计牌的出现次数 */
export function cardsToCountMap(cards: Card[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const c of cards) {
    const k = cardKey(c);
    map.set(k, (map.get(k) ?? 0) + 1);
  }
  return map;
}

/** 生成108张牌 */
export function allCards(): Card[] {
  const suits: Suit[] = ['wan', 'tiao', 'tong'];
  const cards: Card[] = [];
  for (const suit of suits) {
    for (let rank = 1; rank <= 9; rank++) {
      for (let i = 0; i < 4; i++) {
        cards.push({ suit, rank });
      }
    }
  }
  return cards;
}
