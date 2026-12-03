import { describe, expect, it } from 'vitest';
import type { GameEffect } from '../state/gameReducer';
import { chickenHighlightMode, shouldShowSettlement } from './settlementVisibility';

const peng: GameEffect = {
  id: 1,
  kind: 'peng',
  player: 0,
  card: { suit: 'wan', rank: 1 },
};

const hu: GameEffect = {
  id: 2,
  kind: 'hu',
  player: 1,
  card: { suit: 'tong', rank: 9 },
};

const fanJi: GameEffect = {
  id: 3,
  kind: 'fan_ji',
  player: 1,
  card: { suit: 'tiao', rank: 9 },
  relatedCards: [{ suit: 'tiao', rank: 1 }],
};

const catchJi: GameEffect = {
  id: 4,
  kind: 'catch_ji',
  player: 1,
  card: { suit: 'tiao', rank: 9 },
  relatedCards: [{ suit: 'tiao', rank: 1 }],
};

describe('shouldShowSettlement', () => {
  it('没有结算或玩家正在查看牌桌时不显示', () => {
    expect(shouldShowSettlement(false, true, [])).toBe(false);
    expect(shouldShowSettlement(true, false, [])).toBe(false);
  });

  it('队列任意位置仍有胡牌特效时延后显示', () => {
    expect(shouldShowSettlement(true, true, [hu])).toBe(false);
    expect(shouldShowSettlement(true, true, [peng, hu])).toBe(false);
    expect(shouldShowSettlement(true, true, [fanJi])).toBe(false);
    expect(shouldShowSettlement(true, true, [catchJi])).toBe(false);
  });

  it('所有胡牌特效结束后显示，其他动作不再阻挡结算', () => {
    expect(shouldShowSettlement(true, true, [])).toBe(true);
    expect(shouldShowSettlement(true, true, [peng])).toBe(true);
  });
});

describe('chickenHighlightMode', () => {
  it('捉鸡轮到队首时播放标记动画，之前不提前显示', () => {
    expect(chickenHighlightMode(true, [fanJi, catchJi])).toBeNull();
    expect(chickenHighlightMode(true, [catchJi])).toBe('animated');
  });

  it('捉鸡结束后持续保留标记，直到牌局离开结算', () => {
    expect(chickenHighlightMode(true, [])).toBe('persistent');
    expect(chickenHighlightMode(true, [peng])).toBe('persistent');
    expect(chickenHighlightMode(false, [])).toBeNull();
  });
});
