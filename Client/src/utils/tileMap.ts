import type { Card } from '@engine/types/card';

const BASE = `${import.meta.env.BASE_URL}tiles/mahjong_tiles`;

/** Card → PNG 文件名 */
export function tileImage(card: Card): string {
  return `${BASE}/${card.rank}${card.suit}.png`;
}

/** 牌背面图 */
export function tileBack(): string {
  return `${BASE}/back.png`;
}
