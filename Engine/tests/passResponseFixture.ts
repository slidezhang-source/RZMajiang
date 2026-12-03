import type { GameEngine } from '../engine';
import type { Card, Suit } from '../types/card';

export const fiveWan: Card = { suit: 'wan', rank: 5 };
function tiles(suit: Suit, ranks: string): Card[] {
  return Array.from(ranks, rank => ({ suit, rank: Number(rank) }));
}

// 固定尾局。报听者摸切五万，杀报允许其他三家同时响应小胡。
export function preparePassResponses(engine: GameEngine) {
  const table = engine.getContext().table;
  table.currentPlayer = 0;
  table.lastDrawn = fiveWan;
  table.wall = tiles('tong', '7');
  engine.getPlayer(0).isBaoTing = true;
  const sevenWan: Card = { suit: 'wan', rank: 7 };
  engine.getPlayer(0).gangArea = [{ type: 'an', cards: [sevenWan, sevenWan, sevenWan, sevenWan] }];
  engine.getPlayer(0).hand = [...tiles('tiao', '1112223334'), fiveWan];
  engine.getPlayer(1).hand = [...tiles('wan', '46'), ...tiles('tong', '12345678922')];
  engine.getPlayer(2).hand = [...tiles('wan', '4556'), ...tiles('tiao', '123456789')];
  engine.getPlayer(3).hand = [...tiles('wan', '11122233346'), ...tiles('tong', '99')];
}
