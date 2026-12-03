import { describe, expect, it } from 'vitest';
import { DEFAULT_CHICKEN_RULES } from '@engine/config/chicken';
import type { PlayerId, SettlementResult } from '@engine/types/game';
import { buildChickenHighlightRules, buildLiveChickenHighlightRules, burnedChickenPlayer, chickenTileStatus, chickenDisplayStatus } from './chickenHighlightState';

const emptyScores = { 0: 0, 1: 0, 2: 0, 3: 0 } as Record<PlayerId, number>;
const tiao1 = { suit: 'tiao' as const, rank: 1 };
const baseResult = {
  huPlayer: 0,
  huPlayers: [0],
  patterns: ['normal'],
  specialHu: [],
  patternScore: 3,
  finalPatternScore: 3,
  paymentType: 'zimo',
  isSuGuaDou: false,
  flippedCard: { suit: 'tiao', rank: 9 },
  fanPaiJiCards: [tiao1],
  changJiCards: [tiao1],
  jinJiEnabled: true,
  jiScores: emptyScores,
  gangScores: emptyScores,
  tingStatus: { 0: true, 1: false, 2: true, 3: true },
  pairResults: [],
  totals: emptyScores,
  scoreBreakdowns: {
    0: { pattern: 0, ji: 0, gang: 0, total: 0 },
    1: { pattern: 0, ji: 0, gang: 0, total: 0 },
    2: { pattern: 0, ji: 0, gang: 0, total: 0 },
    3: { pattern: 0, ji: 0, gang: 0, total: 0 },
  },
  playerCards: {} as SettlementResult['playerCards'],
} satisfies SettlementResult;

describe('chickenHighlightState', () => {
  it('对局中持续把常鸡标为金光，并保留单张特殊鸡定位', () => {
    const special = {
      kind: 'chong_feng_ji' as const,
      playerId: 2 as PlayerId,
      card: tiao1,
      zone: 'revealed' as const,
    };
    const rules = buildLiveChickenHighlightRules(DEFAULT_CHICKEN_RULES, special);

    expect(rules).not.toBeNull();
    expect(chickenTileStatus(rules!, 0, 'hand', tiao1)).toBe('chang');
    expect(rules?.specialChicken).toEqual(special);
  });

  it('未听玩家的手牌鸡无效，碰杠和明牌鸡标为反赔', () => {
    const rules = buildChickenHighlightRules(baseResult);
    expect(chickenTileStatus(rules, 1, 'hand', tiao1)).toBeNull();
    expect(chickenTileStatus(rules, 1, 'meld', tiao1)).toBe('reverse');
    expect(chickenTileStatus(rules, 1, 'revealed', tiao1)).toBe('reverse');
  });

  it('听牌玩家区分翻牌鸡、常鸡和金鸡', () => {
    const rules = buildChickenHighlightRules(baseResult);
    expect(chickenTileStatus(rules, 0, 'hand', tiao1)).toBe('gold');
    const fanRules = { ...rules, goldKeys: new Set<string>(), changKeys: new Set<string>() };
    expect(chickenTileStatus(fanRules, 0, 'hand', tiao1)).toBe('fan');
    const changRules = { ...rules, goldKeys: new Set<string>(), fanKeys: new Set<string>() };
    expect(chickenTileStatus(changRules, 0, 'hand', tiao1)).toBe('chang');
  });

  it.each(['qiang_gang', 'gang_shang_pao'] as const)('%s 会烧掉点炮者全部鸡牌', specialHu => {
    const result: SettlementResult = {
      ...baseResult,
      paymentType: 'dianpao',
      dianPaoPlayer: 2,
      specialHu: [specialHu],
    };
    const rules = buildChickenHighlightRules(result);
    expect(burnedChickenPlayer(result)).toBe(2);
    expect(chickenTileStatus(rules, 2, 'revealed', tiao1)).toBeNull();
    expect(chickenTileStatus(rules, 0, 'hand', tiao1)).toBe('gold');
  });

  it('流局不捉鸡，所有区域均无鸡牌状态', () => {
    const rules = buildChickenHighlightRules({ ...baseResult, huPlayer: null, huPlayers: [], paymentType: 'liuju' });
    expect(chickenTileStatus(rules, 0, 'hand', tiao1)).toBeNull();
    expect(chickenTileStatus(rules, 1, 'revealed', tiao1)).toBeNull();
  });
});

describe('鸡牌显示优先级', () => {
  it('金鸡与冲锋或责任鸡重合时仍显示金鸡', () => {
    expect(chickenDisplayStatus('gold', true)).toBe('gold');
    expect(chickenDisplayStatus('chang', true)).toBe('special');
    expect(chickenDisplayStatus('reverse', true)).toBe('reverse');
    expect(chickenDisplayStatus(null, true)).toBeNull();
  });
});
