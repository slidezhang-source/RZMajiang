import { JIAN_GANG_THREE_SCORING } from '../config/jianGangThree';
/**
 * 集成测试：模拟完整游戏流水线
 * 手动构造牌局，验证从胡牌判定到结算的全链路
 */
import { describe, it, expect } from 'vitest';
import { type Card, cardSort, cardEq, allCards, CHANG_JI } from '../types/card';
import type { PlayerId, PlayerState, TableState, GameContext } from '../types/game';
import { createPlayer, createWall, deal, draw } from '../core/table';
import { canHu, isTing, getPatterns, calcJiScoreFull, calcResponsibilityJiAdjustments, getSpecialHu, isSuGuaDou } from '../core/rules';
import { fullSettlement, liujuSettlement, calcTotals, settlePairs } from '../core/settlement';

function w(rank: number): Card { return { suit: 'wan', rank }; }
function t(rank: number): Card { return { suit: 'tiao', rank }; }
function T(rank: number): Card { return { suit: 'tong', rank }; }

describe('完整游戏流水线', () => {
  it('冲锋鸡按全桌出牌顺序判定，后续玩家的同种常鸡不翻倍', () => {
    const players = [createPlayer(0), createPlayer(1), createPlayer(2), createPlayer(3)];
    players[0].discardHistory = [t(1)];
    players[1].discardHistory = [t(1)];
    const table = createMockTable();
    table.discardZone = [t(1), t(1)];
    table.discardRecords = [
      { playerId: 0, card: t(1) },
      { playerId: 1, card: t(1) },
    ];
    const context: GameContext = { players, table };

    expect(calcJiScoreFull(0, context, w(9), null, [], true, undefined, JIAN_GANG_THREE_SCORING).score).toBe(3);
    expect(calcJiScoreFull(1, context, w(9), null, [], true, undefined, JIAN_GANG_THREE_SCORING).score).toBe(1);
  });

  it('责任鸡从打出者转移到碰牌者，并仅对责任人补冲锋差额', () => {
    const players = [createPlayer(0), createPlayer(1), createPlayer(2), createPlayer(3)];
    players[0].discardHistory = [t(1)];
    players[1].pengArea = [t(1), t(1), t(1)];
    const table = createMockTable();
    table.discardRecords = [{
      playerId: 0,
      card: t(1),
      claimedBy: 1,
      claimType: 'peng',
    }];
    const context: GameContext = { players, table };

    expect(calcJiScoreFull(0, context, w(9), null, [], true, undefined, JIAN_GANG_THREE_SCORING).score).toBe(0);
    expect(calcJiScoreFull(1, context, w(9), null, [], true, undefined, JIAN_GANG_THREE_SCORING).score).toBe(3);
    expect(calcResponsibilityJiAdjustments(table.discardRecords, w(9))).toEqual({
      1: { 0: 2 },
    });
  });

  it('责任鸡与金鸡重叠时，对责任人补足金色冲锋鸡差额', () => {
    const records = [{
      playerId: 0 as PlayerId,
      card: T(8),
      claimedBy: 1 as PlayerId,
      claimType: 'ming_gang' as const,
    }];

    expect(calcResponsibilityJiAdjustments(records, T(8))).toEqual({
      1: { 0: 6 },
    });
  });

  it('未听牌只计明牌区的鸡，暗手鸡不计分，暗杠鸡仍计分', () => {
    const players = [createPlayer(0), createPlayer(1), createPlayer(2), createPlayer(3)];
    players[2].hand = [t(1)];
    players[2].gangArea = [{
      type: 'an',
      cards: [T(8), T(8), T(8), T(8)],
    }];
    const context: GameContext = { players, table: createMockTable() };

    expect(calcJiScoreFull(2, context, w(9), null, [], false, undefined, JIAN_GANG_THREE_SCORING).score).toBe(4);
    expect(calcJiScoreFull(2, context, w(9), null, [], true, undefined, JIAN_GANG_THREE_SCORING).score).toBe(5);
  });

  it('自摸胡 → 判定 → 结算 全链路', () => {
    // A玩家手牌：123万 456万 789万 111条 44筒（听44筒或1条）
    // A摸到1条自摸 → 胡牌
    const aHand = [w(1),w(2),w(3), w(4),w(5),w(6), w(7),w(8),w(9), t(1),t(1), t(4), t(4)];
    const huCard = t(1);

    // 验证可以胡
    expect(canHu(aHand, huCard)).toBe(true);

    // 构造玩家状态
    const players: PlayerState[] = [
      createPlayer(0), createPlayer(1), createPlayer(2), createPlayer(3),
    ];
    players[0].hand = aHand; // A 听牌

    // B 随便给一副可以听的牌
    players[1].hand = [w(1),w(1),w(1), w(2),w(2),w(2), w(3),w(3),w(3), w(4),w(4),w(4), w(5)];
    // C 未听牌
    players[2].hand = [w(1),w(2),w(4),w(5),w(7),w(8),T(1),T(3),T(5),t(2),t(4),t(6),t(8)];
    // D 未听牌
    players[3].hand = [w(1),w(3),w(5),w(7),w(9),T(2),T(4),T(6),t(1),t(3),t(5),t(7),t(9)];

    // 听牌判定
    const tingStatus: Record<PlayerId, boolean> = {
      0: isTing(players[0].hand),
      1: isTing(players[1].hand),
      2: isTing(players[2].hand),
      3: isTing(players[3].hand),
    };
    expect(tingStatus[0]).toBe(true);
    expect(tingStatus[1]).toBe(true);

    // 牌型判定
    const ctx: GameContext = { players, table: createMockTable() };
    const patterns = getPatterns(ctx, 0, huCard);
    // 应该是小牌(normal)
    expect(patterns).toContain('normal');

    // 特殊胡（无）
    const specialHu = getSpecialHu(0, ctx, {});

    // 鸡分（简化，给A的鸡分设个值，其他人为0）
    const jiScores: Record<PlayerId, number> = { 0: 3, 1: 2, 2: 0, 3: 0 };
    const gangScores: Record<PlayerId, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };

    // 执行结算
    const result = fullSettlement(
      players, 0, 'zimo', undefined,
      patterns, specialHu,
      jiScores, gangScores, tingStatus, undefined, JIAN_GANG_THREE_SCORING,
    );

    // 验证零和
    const sum = Object.values(result.totals).reduce((a, b) => a + b, 0);
    expect(sum).toBe(0);

    // A是赢家，应收
    expect(result.totals[0]).toBeGreaterThan(0);
    // B听牌，应收A的鸡分差额（A鸡3 > B鸡2，B付A 1，但B也收A的牌型分...不对，A自摸所有人都付牌型分）
    // B付给A: 鸡差额-1(B付A)+牌型3=4, 付给C/D? 不需要，C/D未听牌...
    // A收B: 1(鸡差) + 3(牌型) = 4
    // C(未听牌)付A: 鸡0+杠0+A鸡3+A杠0+牌型3 = 6
    // D(未听牌)付A: 6
    // B收C: C未听牌→B听牌: 鸡0+杠0+B鸡2+B杠0=2
    // B收D: 2
    // C和D都未听牌，不结算
    expect(result.totals[0]).toBe(16); // 4+6+6
    expect(result.totals[1]).toBe(0);  // B: -4+2+2 = 0
    expect(result.totals[2]).toBe(-8); // C: -6-2 = -8
    expect(result.totals[3]).toBe(-8); // D: -6-2 = -8
  });

  it('清一色自摸 → 13分 + 结算', () => {
    // 全部万子：111万 234万 456万 789万 55万
    const hand = [w(1),w(1),w(1), w(2),w(3),w(4), w(4),w(5),w(6), w(7),w(8),w(9), w(5)];
    const huCard = w(5);

    expect(canHu(hand, huCard)).toBe(true);

    const players: PlayerState[] = [
      createPlayer(0), createPlayer(1), createPlayer(2), createPlayer(3),
    ];
    players[0].hand = hand;

    const tingStatus: Record<PlayerId, boolean> = {
      0: true, 1: false, 2: false, 3: false,
    };

    const ctx: GameContext = { players, table: createMockTable() };
    const patterns = getPatterns(ctx, 0, huCard);
    expect(patterns).toContain('qing_yi_se');

    const jiScores: Record<PlayerId, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };
    const gangScores: Record<PlayerId, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };

    const result = fullSettlement(
      players, 0, 'zimo', undefined,
      patterns, [],
      jiScores, gangScores, tingStatus, undefined, JIAN_GANG_THREE_SCORING,
    );

    const sum = Object.values(result.totals).reduce((a, b) => a + b, 0);
    expect(sum).toBe(0);

    // 清一色13分，自摸三家各付13
    expect(result.finalPatternScore).toBe(13);
    expect(result.totals[0]).toBe(39); // 13×3
    expect(result.totals[1]).toBe(-13);
    expect(result.totals[2]).toBe(-13);
    expect(result.totals[3]).toBe(-13);
  });

  it('七对自摸 → 13分 + 结算', () => {
    // 7对（混花色，避免清一色）
    const hand = [w(1),w(1),w(2),w(2),w(3),w(3), t(1),t(1), t(2),t(2), T(5),T(5), T(6)];
    const huCard = T(6);

    expect(canHu(hand, huCard)).toBe(true);

    const players: PlayerState[] = [
      createPlayer(0), createPlayer(1), createPlayer(2), createPlayer(3),
    ];
    players[0].hand = hand;
    // 其他玩家全部未听牌
    players[1].hand = [w(1),w(3),w(5),w(7),w(9),T(1),T(3),T(5),t(2),t(4),t(6),t(8),T(9)];
    players[2].hand = [w(1),w(3),w(5),w(7),w(9),T(1),T(3),T(5),t(2),t(4),t(6),t(8),T(9)];
    players[3].hand = [w(1),w(3),w(5),w(7),w(9),T(1),T(3),T(5),t(2),t(4),t(6),t(8),T(9)];

    const tingStatus: Record<PlayerId, boolean> = {
      0: true, 1: false, 2: false, 3: false,
    };

    const ctx: GameContext = { players, table: createMockTable() };
    const patterns = getPatterns(ctx, 0, huCard);
    expect(patterns).toContain('qi_dui');

    const jiScores: Record<PlayerId, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };
    const gangScores: Record<PlayerId, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };

    const result = fullSettlement(
      players, 0, 'zimo', undefined,
      patterns, [],
      jiScores, gangScores, tingStatus, undefined, JIAN_GANG_THREE_SCORING,
    );

    const sum = Object.values(result.totals).reduce((a, b) => a + b, 0);
    expect(sum).toBe(0);

    expect(result.finalPatternScore).toBe(13);
    expect(result.totals[0]).toBe(39);
  });

  it('杠上花 → 牌型分×2', () => {
    // 小牌自摸3分，杠上花×2 = 6分
    const hand = [w(1),w(2),w(3), w(4),w(5),w(6), w(7),w(8),w(9), t(1),t(1), t(4), t(4)];
    const huCard = t(1);

    const players: PlayerState[] = [
      createPlayer(0), createPlayer(1), createPlayer(2), createPlayer(3),
    ];
    players[0].hand = hand;
    // 给A一个杠（用于杠上花判定）
    players[0].gangArea.push({ cards: [w(1),w(1),w(1),w(1)], type: 'an' });
    // 其他玩家未听牌
    players[1].hand = [w(1),w(3),w(5),w(7),w(9),T(1),T(3),T(5),t(2),t(4),t(6),t(8),T(9)];
    players[2].hand = [w(1),w(3),w(5),w(7),w(9),T(1),T(3),T(5),t(2),t(4),t(6),t(8),T(9)];
    players[3].hand = [w(1),w(3),w(5),w(7),w(9),T(1),T(3),T(5),t(2),t(4),t(6),t(8),T(9)];

    const tingStatus: Record<PlayerId, boolean> = {
      0: true, 1: false, 2: false, 3: false,
    };

    const ctx: GameContext = { players, table: createMockTable() };
    const patterns = getPatterns(ctx, 0, huCard);
    const specialHu = getSpecialHu(0, ctx, { isGangShangHua: true });

    expect(specialHu).toContain('gang_shang_hua');

    const jiScores: Record<PlayerId, number> = { 0: 1, 1: 0, 2: 0, 3: 0 }; // 鸡分>0 避免素瓜豆
    const gangScores: Record<PlayerId, number> = { 0: 6, 1: 0, 2: 0, 3: 0 }; // A暗杠6分

    const result = fullSettlement(
      players, 0, 'zimo', undefined,
      patterns, specialHu,
      jiScores, gangScores, tingStatus, undefined, JIAN_GANG_THREE_SCORING,
    );

    const sum = Object.values(result.totals).reduce((a, b) => a + b, 0);
    expect(sum).toBe(0);

    // 牌型分: 3×2(杠上花)=6
    expect(result.finalPatternScore).toBe(6);

    // A收：每人牌型6 + 杠分(每个未听牌玩家付A: 0+0+6+1+6 = 13)
    // B→A: B杠0+B鸡0+A杠6+A鸡1+牌型6 = 13
    // C→A: 13, D→A: 13
    expect(result.totals[0]).toBe(39);
    expect(result.totals[1]).toBe(-13);
    expect(result.totals[2]).toBe(-13);
    expect(result.totals[3]).toBe(-13);
  });

  it('大对子+清一色 → 分数加算 8+13=21', () => {
    // 全部万子 + 全刻字+将
    const hand = [w(1),w(1),w(1), w(2),w(2),w(2), w(3),w(3),w(3), w(4),w(4),w(4), w(5)];
    const huCard = w(5);

    const players: PlayerState[] = [
      createPlayer(0), createPlayer(1), createPlayer(2), createPlayer(3),
    ];
    players[0].hand = hand;
    players[1].hand = [w(1),w(3),w(5),w(7),w(9),T(1),T(3),T(5),t(2),t(4),t(6),t(8),T(9)];
    players[2].hand = [w(1),w(3),w(5),w(7),w(9),T(1),T(3),T(5),t(2),t(4),t(6),t(8),T(9)];
    players[3].hand = [w(1),w(3),w(5),w(7),w(9),T(1),T(3),T(5),t(2),t(4),t(6),t(8),T(9)];

    const tingStatus: Record<PlayerId, boolean> = {
      0: true, 1: false, 2: false, 3: false,
    };

    const ctx: GameContext = { players, table: createMockTable() };
    const patterns = getPatterns(ctx, 0, huCard);
    expect(patterns).toContain('da_dui_zi');
    expect(patterns).toContain('qing_yi_se');

    const jiScores: Record<PlayerId, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };
    const gangScores: Record<PlayerId, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };

    const result = fullSettlement(
      players, 0, 'zimo', undefined,
      patterns, [],
      jiScores, gangScores, tingStatus, undefined, JIAN_GANG_THREE_SCORING,
    );

    const sum = Object.values(result.totals).reduce((a, b) => a + b, 0);
    expect(sum).toBe(0);

    expect(result.finalPatternScore).toBe(21); // 8+13
    expect(result.totals[0]).toBe(63); // 21×3
  });
});

function createMockTable(): TableState {
  return {
    wall: [],
    discardZone: [],
    discardRecords: [],
    currentPhase: 'settlement' as any,
    currentPlayer: 0 as PlayerId,
    dealer: 0 as PlayerId,
    turnCount: 0,
    lastDiscard: undefined,
    lastDrawn: undefined,
    tongXingZheng: new Set(),
  };
}
