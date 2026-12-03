import { describe, expect, it } from 'vitest';
import { cardKey, type Card } from '@engine/types/card';
import { DEFAULT_CHICKEN_RULES } from '@engine/config/chicken';
import { createScoringRules } from '@engine/config/scoring';
import { getCurrentTingHint, getDiscardTingHints, tingDiscardRecords } from './tingHints';

function w(rank: number): Card { return { suit: 'wan', rank }; }
function t(rank: number): Card { return { suit: 'tiao', rank }; }
function T(rank: number): Card { return { suit: 'tong', rank }; }

const drawnReadyHand = [
  w(1), w(2), w(3), w(4), w(5), w(6), w(7), w(8), w(9),
  t(1), t(2), t(3), T(5), T(5),
];

describe('听牌提示计算', () => {
  it('模拟每一种弃牌并返回打出后形成的听口', () => {
    const hints = getDiscardTingHints(drawnReadyHand, 0, drawnReadyHand);
    const discardFiveTong = hints.get(cardKey(T(5)));

    expect(discardFiveTong).not.toBeNull();
    expect(discardFiveTong?.waits).toEqual([{ card: T(5), remaining: 2, score: 5, normalDianPaoEligible: false, patterns: ['normal'] }]);
    expect(discardFiveTong?.totalRemaining).toBe(2);
  });

  it('剩余张数扣除手牌、弃牌和碰杠区等全部可见牌', () => {
    const readyHand = drawnReadyHand.slice(0, -1);
    const hint = getCurrentTingHint(
      readyHand,
      0,
      [...readyHand, T(5), T(5)],
      null,
    );

    expect(hint?.waits).toEqual([{ card: T(5), remaining: 1, score: 5, normalDianPaoEligible: false, patterns: ['normal'] }]);
    expect(hint?.totalRemaining).toBe(1);
  });

  it('摸牌后仍展示移除刚摸牌之前已有的听口', () => {
    const hint = getCurrentTingHint(drawnReadyHand, 0, drawnReadyHand, 13);

    expect(hint?.waits).toEqual([{ card: T(5), remaining: 2, score: 5, normalDianPaoEligible: false, patterns: ['normal'] }]);
  });

  it('按每一种听张展示对应的基础牌型分', () => {
    const readyPureSuit = [
      w(1), w(2), w(3), w(4), w(5), w(6), w(7), w(8), w(9),
      w(2), w(3), w(4), w(5),
    ];
    const hint = getCurrentTingHint(readyPureSuit, 0, readyPureSuit, null);

    expect(hint?.waits.length).toBeGreaterThan(0);
    expect(hint?.waits.every(wait => wait.score >= 10)).toBe(true);
    expect(hint?.waits.every(wait => wait.normalDianPaoEligible)).toBe(true);
  });

  it('有杠形成通行证后，小牌听张标记为可点炮胡', () => {
    const readyHand = drawnReadyHand.slice(0, -1);
    const hint = getCurrentTingHint(readyHand, 0, readyHand, null, {
      gangEntries: [{ type: 'an', cards: [w(9), w(9), w(9), w(9)] }],
    });

    expect(hint?.waits[0]?.normalDianPaoEligible).toBe(true);
  });

  it('开启地龙后展示所碰牌为唯一听张，并按龙七对计分', () => {
    const readyHand = [
      w(1), w(1), w(4), w(4), w(7), w(7),
      t(2), t(2), T(5), T(5),
    ];
    const scoringRules = createScoringRules({
      enabledPatterns: { diLong: true },
      patternScores: { long_qi_dui: 47 },
    });
    const visibleCards = [...readyHand, T(9), T(9), T(9)];

    const hint = getCurrentTingHint(readyHand, 1, visibleCards, null, {
      pengCards: [T(9), T(9), T(9)],
      scoringRules,
    });

    expect(hint?.waits).toEqual([{
      card: T(9),
      remaining: 1,
      score: 47,
      patterns: ['di_long'],
      normalDianPaoEligible: true,
    }]);
  });
});

describe('自己的鸡分、杠分与报听牌型', () => {
  const ready = drawnReadyHand.slice(0, -1);
  it('按自己的手牌、弃牌、碰杠区汇总，使用自定义计分', () => {
    const scoringRules = createScoringRules({ ji: { changJiScore: 2 }, gangScores: { an: 9 } });
    const hint = getCurrentTingHint(ready, 0, ready, null, {
      playerId: 2, discardHistory: [t(1)],
      discardRecords: [{ playerId: 2, card: t(1) }],
      pengCards: [t(1), t(1), t(1)],
      gangEntries: [{ type: 'an', cards: [w(9), w(9), w(9), w(9)] }], scoringRules,
    });
    // 手中1张、弃牌1张、碰区3张常鸡，首张弃牌补冲锋倍率。
    expect(hint?.jiScore).toBe(12);
    expect(hint?.gangScore).toBe(9);
  });
  it('弃牌预览保留鸡牌所有权，并计算本次新成立的冲锋鸡', () => {
    const hint = getDiscardTingHints(drawnReadyHand, 0, drawnReadyHand).get(cardKey(t(1)));
    expect(hint).toBeDefined();
    expect(hint?.jiScore).toBe(4);
    const afterOtherDiscard = getDiscardTingHints(drawnReadyHand, 0, drawnReadyHand, {
      discardRecords: [{ playerId: 1, card: t(1) }],
    }).get(cardKey(t(1)));
    expect(afterOtherDiscard?.jiScore).toBe(2);
  });
  it('被碰走的鸡不再属于出牌者，取得者显示自己的责任鸡补分', () => {
    const records = tingDiscardRecords([
      { player: 1, action: 'discard', card: t(1) },
      { player: 2, action: 'peng', card: t(1) },
    ]);
    expect(records[0]).toMatchObject({ playerId: 1, claimedBy: 2, claimType: 'peng' });
    const source = getCurrentTingHint(ready, 0, ready, null, { playerId: 1, discardHistory: [t(1)], discardRecords: records });
    expect(source?.jiScore).toBe(2); // 仅手中一张
    const holder = getCurrentTingHint(ready, 0, ready, null, { playerId: 2, pengCards: [t(1), t(1), t(1)], discardRecords: records });
    expect(holder?.jiScore).toBe(10);
    expect(holder?.responsibilityScore).toBe(2);
  });
  it('摸牌后的当前提示计入刚摸到的常鸡，听口仍按摸牌前计算', () => {
    const drawn = [...ready, t(1)];
    const hint = getCurrentTingHint(drawn, 0, drawn, drawn.length - 1);
    expect(hint?.jiScore).toBe(4);
    expect(hint?.waits[0]?.card).toEqual(T(5));
  });
  it('报听标签和分数同时计算，报听预览与正式声明有所区分', () => {
    const scoringRules = createScoringRules({ patternScores: { bao_ting_hu: 17 } });
    const declared = getCurrentTingHint(ready, 0, ready, null, { isBaoTing: true, scoringRules });
    expect(declared?.baoTing).toBe('declared');
    expect(declared?.waits[0]?.patterns).toContain('bao_ting_hu');
    expect(declared?.waits[0]?.score).toBe(17);
    const preview = getDiscardTingHints(drawnReadyHand, 0, drawnReadyHand, { previewBaoTing: true }).get(cardKey(T(5)));
    expect(preview?.baoTing).toBe('preview');
    expect(preview?.waits[0]?.patterns).toContain('bao_ting_hu');
  });
  it('关闭常鸡时不显示鸡分，清一色听口提供对应牌型标签', () => {
    const chickenRules = { ...DEFAULT_CHICKEN_RULES, enabled: { ...DEFAULT_CHICKEN_RULES.enabled, changJi: false } };
    expect(getCurrentTingHint(ready, 0, ready, null, { chickenRules })?.jiScore).toBe(0);
    const pure = [w(1),w(2),w(3),w(4),w(5),w(6),w(7),w(8),w(9),w(2),w(3),w(4),w(5)];
    expect(getCurrentTingHint(pure, 0, pure, null)?.waits.every(wait => wait.patterns?.includes('qing_yi_se'))).toBe(true);
  });
});
