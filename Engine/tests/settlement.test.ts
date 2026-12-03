import { JIAN_GANG_THREE_SCORING } from '../config/jianGangThree';
/**
 * 结算模块测试
 * 使用 RULES.md 第7.4节示例数据验证
 */
import { describe, it, expect } from 'vitest';
import type { Card } from '../types/card';
import type { PlayerId, PlayerState, Pattern, SpecialHu } from '../types/game';
import { createPlayer } from '../core/table';
import { settlePairs, calcTotals, calcPlayerScoreBreakdowns, createSettlementPlayerCards, fullSettlement, getSettlementTingStatus, liujuSettlement, multiHuSettlement } from '../core/settlement';

function w(rank: number): Card { return { suit: 'wan', rank }; }
function t(rank: number): Card { return { suit: 'tiao', rank }; }
function T(rank: number): Card { return { suit: 'tong', rank }; }

function makePlayers(): PlayerState[] {
  return [
    createPlayer(0),
    createPlayer(1),
    createPlayer(2),
    createPlayer(3),
  ];
}

describe('settlePairs - 逐对结算', () => {
  it('责任鸡持有人听牌时，对责任人按冲锋鸡、对其他玩家按常鸡结算', () => {
    const players = makePlayers();
    const jiScores: Record<PlayerId, number> = { 0: 0, 1: 3, 2: 0, 3: 0 };
    const gangScores: Record<PlayerId, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };
    const tingStatus: Record<PlayerId, boolean> = { 0: true, 1: true, 2: false, 3: false };

    const pairs = settlePairs(
      players, 1, 'zimo', undefined, 0,
      jiScores, gangScores, tingStatus,
      { 1: { 0: 2 } },
    );

    expect(pairs.find(pair => pair.from === 0 && pair.to === 1)?.amount).toBe(5);
    expect(pairs.find(pair => pair.from === 2 && pair.to === 1)?.amount).toBe(3);
    expect(pairs.find(pair => pair.from === 3 && pair.to === 1)?.amount).toBe(3);
  });

  it('责任鸡持有人未听而责任人听牌时，向责任人赔冲锋鸡、向其他听牌者赔常鸡', () => {
    const players = makePlayers();
    const jiScores: Record<PlayerId, number> = { 0: 0, 1: 3, 2: 0, 3: 0 };
    const gangScores: Record<PlayerId, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };
    const tingStatus: Record<PlayerId, boolean> = { 0: true, 1: false, 2: true, 3: false };

    const pairs = settlePairs(
      players, 0, 'zimo', undefined, 0,
      jiScores, gangScores, tingStatus,
      { 1: { 0: 2 } },
    );

    expect(pairs.find(pair => pair.from === 1 && pair.to === 0)?.amount).toBe(5);
    expect(pairs.find(pair => pair.from === 1 && pair.to === 2)?.amount).toBe(3);
  });

  it('按实际鸡分逐对结算且无杠时四家杠分净额均为零', () => {
    const players = makePlayers();
    const jiScores: Record<PlayerId, number> = { 0: 4, 1: 1, 2: 2, 3: 5 };
    const gangScores: Record<PlayerId, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };
    const tingStatus: Record<PlayerId, boolean> = { 0: true, 1: true, 2: true, 3: false };

    const pairResults = settlePairs(
      players, 0, 'zimo', undefined, 3,
      jiScores, gangScores, tingStatus,
    );
    const payment = (from: PlayerId, to: PlayerId) =>
      pairResults.find(pair => pair.from === from && pair.to === to)?.amount;

    expect(payment(1, 0)).toBe(6);
    expect(payment(2, 0)).toBe(5);
    expect(payment(3, 0)).toBe(12);
    expect(payment(1, 2)).toBe(1);
    expect(payment(3, 1)).toBe(6);
    expect(payment(3, 2)).toBe(7);
    expect(calcTotals(pairResults)).toEqual({ 0: 23, 1: -1, 2: 3, 3: -25 });

    expect(calcPlayerScoreBreakdowns(
      0, 'zimo', undefined, 3,
      jiScores, gangScores, tingStatus,
    )).toEqual({
      0: { pattern: 9, ji: 14, gang: 0, total: 23 },
      1: { pattern: -3, ji: 2, gang: 0, total: -1 },
      2: { pattern: -3, ji: 6, gang: 0, total: 3 },
      3: { pattern: -3, ji: -22, gang: 0, total: -25 },
    });
  });

  it('RULES.md 示例：A自摸小牌3分 + 捉鸡', () => {
    /*
      局面：
      A(0): 胡牌自摸，牌型分3，鸡分3
      B(1): 听牌，鸡分2
      C(2): 未听牌，鸡分4
      D(3): 未听牌，鸡分2，杠分3

      预期：
      B→A: (A3-B2)+(A0-B0)+A3 = 4
      C→A: C4+C0+A3+A0+A3 = 10
      D→A: D2+D3+A3+A0+A3 = 11
      C→B: C4+C0+B2+B0 = 6
      D→B: D2+D3+B2+B0 = 7
      C↔D: 双方未听牌 = 0

      A=+25, B=+9, C=-16, D=-18, 合计=0
    */

    const players = makePlayers();

    const jiScores: Record<PlayerId, number> = { 0: 3, 1: 2, 2: 4, 3: 2 };
    const gangScores: Record<PlayerId, number> = { 0: 0, 1: 0, 2: 0, 3: 3 };
    const tingStatus: Record<PlayerId, boolean> = { 0: true, 1: true, 2: false, 3: false };

    const pairResults = settlePairs(
      players,
      0,           // huPlayer A
      'zimo',      // 自摸
      undefined,    // 无点炮者
      3,            // 牌型分
      jiScores,
      gangScores,
      tingStatus,
    );

    // 逐对验证
    const findPair = (from: PlayerId, to: PlayerId) =>
      pairResults.find(p => p.from === from && p.to === to);

    // B→A = 4
    const ba = findPair(1, 0);
    expect(ba).toBeDefined();
    expect(ba!.amount).toBe(4);

    // C→A = 10
    const ca = findPair(2, 0);
    expect(ca).toBeDefined();
    expect(ca!.amount).toBe(10);

    // D→A = 11
    const da = findPair(3, 0);
    expect(da).toBeDefined();
    expect(da!.amount).toBe(11);

    // C→B = 6
    const cb = findPair(2, 1);
    expect(cb).toBeDefined();
    expect(cb!.amount).toBe(6);

    // D→B = 7
    const db = findPair(3, 1);
    expect(db).toBeDefined();
    expect(db!.amount).toBe(7);

    // C↔D 不结算
    const cd = findPair(2, 3);
    const dc = findPair(3, 2);
    expect(cd).toBeUndefined();
    expect(dc).toBeUndefined();

    // 总分
    const totals = calcTotals(pairResults);
    expect(totals[0]).toBe(25);   // A = +25
    expect(totals[1]).toBe(9);    // B = +9
    expect(totals[2]).toBe(-16);  // C = -16
    expect(totals[3]).toBe(-18);  // D = -18

    // 零和校验
    const sum = totals[0] + totals[1] + totals[2] + totals[3];
    expect(sum).toBe(0);

    const scores = calcPlayerScoreBreakdowns(
      0, 'zimo', undefined, 3,
      jiScores, gangScores, tingStatus,
    );
    expect(scores[0]).toEqual({ pattern: 9, ji: 13, gang: 3, total: 25 });
    expect(scores[1]).toEqual({ pattern: -3, ji: 9, gang: 3, total: 9 });
    expect(scores[2]).toEqual({ pattern: -3, ji: -13, gang: 0, total: -16 });
    expect(scores[3]).toEqual({ pattern: -3, ji: -9, gang: -6, total: -18 });
  });

  it('点炮胡：只有点炮者付牌型分', () => {
    const players = makePlayers();

    const jiScores: Record<PlayerId, number> = { 0: 3, 1: 0, 2: 0, 3: 0 };
    const gangScores: Record<PlayerId, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };
    const tingStatus: Record<PlayerId, boolean> = { 0: true, 1: false, 2: false, 3: false };
    // A点炮胡B，B是点炮者
    const pairResults = settlePairs(
      players,
      0,           // huPlayer A
      'dianpao',   // 点炮
      1,           // B是点炮者
      3,           // 牌型分
      jiScores,
      gangScores,
      tingStatus,
    );

    // B→A: B鸡0+B杠0+A鸡3+A杠0+牌型3 = 6
    const ba = pairResults.find(p => p.from === 1 && p.to === 0);
    expect(ba).toBeDefined();
    expect(ba!.amount).toBe(6);
    expect(ba!.breakdown.patternPay).toBe(3);

    // C(未听牌) 不应付 A 的牌型分
    const ca = pairResults.find(p => p.from === 2 && p.to === 0);
    expect(ca).toBeDefined();
    expect(ca!.amount).toBe(3); // C鸡0+C杠0+A鸡3+A杠0=3（无牌型分）

    // D 同理
    const da = pairResults.find(p => p.from === 3 && p.to === 0);
    expect(da).toBeDefined();
    expect(da!.amount).toBe(3);
  });

  it('一炮多响时点炮者分别支付每名胡牌者的牌型分', () => {
    const players = makePlayers();
    const jiScores: Record<PlayerId, number> = { 0: 1, 1: 1, 2: 1, 3: 1 };
    const zeroScores: Record<PlayerId, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };
    const tingStatus: Record<PlayerId, boolean> = { 0: true, 1: true, 2: true, 3: true };

    const result = multiHuSettlement(
      players,
      [
        { playerId: 0, patterns: ['normal'], specialHu: [] },
        { playerId: 1, patterns: ['qing_yi_se'], specialHu: [] },
      ],
      3,
      jiScores,
      zeroScores,
      tingStatus,
      {
        winningCard: w(5),
        isSelfDraw: false,
        discardRecords: [{ playerId: 3, card: w(5) }],
      }, JIAN_GANG_THREE_SCORING,
    );

    expect(result.huPlayers).toEqual([0, 1]);
    expect(result.totals).toEqual({ 0: 3, 1: 13, 2: 0, 3: -16 });
    expect(result.scoreBreakdowns[0].pattern).toBe(3);
    expect(result.scoreBreakdowns[1].pattern).toBe(13);
    expect(result.scoreBreakdowns[3].pattern).toBe(-16);
    expect(result.pairResults).toEqual(expect.arrayContaining([
      expect.objectContaining({ from: 3, to: 0, amount: 3 }),
      expect.objectContaining({ from: 3, to: 1, amount: 13 }),
    ]));
  });

  it('流局：未听牌者赔听牌者', () => {
    const players = makePlayers();

    const jiScores: Record<PlayerId, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };
    const gangScores: Record<PlayerId, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };
    const tingStatus: Record<PlayerId, boolean> = { 0: true, 1: true, 2: false, 3: false };
    // A听、B听、C没听、D没听

    const pairResults = settlePairs(
      players,
      null,        // 流局
      'liuju',
      undefined,
      3,           // 小牌3分
      jiScores,
      gangScores,
      tingStatus,
    );

    // C→A: C赔A牌型分3
    const ca = pairResults.find(p => p.from === 2 && p.to === 0);
    expect(ca).toBeDefined();
    expect(ca!.amount).toBe(3);

    // C→B: C赔B牌型分3
    const cb = pairResults.find(p => p.from === 2 && p.to === 1);
    expect(cb).toBeDefined();
    expect(cb!.amount).toBe(3);

    // D→A: D赔A牌型分3
    const da = pairResults.find(p => p.from === 3 && p.to === 0);
    expect(da).toBeDefined();
    expect(da!.amount).toBe(3);

    // D→B: D赔B牌型分3
    const db = pairResults.find(p => p.from === 3 && p.to === 1);
    expect(db).toBeDefined();
    expect(db!.amount).toBe(3);

    // A↔B 双方听牌，无差额
    const ab = pairResults.find(p => (p.from === 0 && p.to === 1) || (p.from === 1 && p.to === 0));
    expect(ab).toBeUndefined();

    // C↔D 双方未听牌
    const cd = pairResults.find(p => (p.from === 2 && p.to === 3) || (p.from === 3 && p.to === 2));
    expect(cd).toBeUndefined();

    const totals = calcTotals(pairResults);
    expect(totals[0]).toBe(6);   // A 收两个3分
    expect(totals[1]).toBe(6);   // B 收两个3分
    expect(totals[2]).toBe(-6);  // C 付两个3分
    expect(totals[3]).toBe(-6);  // D 付两个3分
    expect(totals[0] + totals[1] + totals[2] + totals[3]).toBe(0);
  });
});

describe('getSettlementTingStatus', () => {
  it('胡牌者即使已经是完成手牌也必须标记为听牌', () => {
    const players = makePlayers();
    players[0].hand = [
      w(1), w(2), w(3),
      w(4), w(5), w(6),
      w(7), w(8), w(9),
      t(1), t(2), t(3),
      T(5), T(5),
    ];

    const status = getSettlementTingStatus(players, 0);

    expect(status[0]).toBe(true);

    const result = fullSettlement(
      players,
      0,
      'zimo',
      undefined,
      ['normal'],
      [],
      { 0: 0, 1: 0, 2: 0, 3: 0 },
      { 0: 0, 1: 0, 2: 0, 3: 0 },
      status, undefined, JIAN_GANG_THREE_SCORING,
    );
    expect(result.totals).toEqual({ 0: 18, 1: -6, 2: -6, 3: -6 });
    expect(result.pairResults.filter(pair => pair.amount > 0)).toHaveLength(3);
  });

  it('流局时不强制任何玩家为听牌', () => {
    const players = makePlayers();
    players.forEach(player => {
      player.hand = [w(1), w(1)];
    });

    expect(getSettlementTingStatus(players, null)).toEqual({
      0: false,
      1: false,
      2: false,
      3: false,
    });
  });

  it('流局按每名听牌者的最高牌型分别查叫，并以负数记录赔付', () => {
    const players = makePlayers();
    // A 听五万，胡后为清一色 13 分。
    players[0].hand = [
      w(1), w(1), w(1),
      w(2), w(3), w(4),
      w(4), w(5), w(6),
      w(7), w(8), w(9),
      w(5),
    ];
    // B 听五筒，胡后为小牌 3 分。
    players[1].hand = [
      w(1), w(2), w(3),
      w(4), w(5), w(6),
      w(7), w(8), w(9),
      t(1), t(2), t(3),
      T(5),
    ];
    players[2].hand = [w(1), w(1)];
    players[3].hand = [t(2), T(3)];

    const result = liujuSettlement(players, {
      0: true, 1: true, 2: false, 3: false,
    }, [], JIAN_GANG_THREE_SCORING);

    expect(result.pairResults.find(pair => pair.from === 2 && pair.to === 0)?.amount).toBe(13);
    expect(result.pairResults.find(pair => pair.from === 2 && pair.to === 1)?.amount).toBe(3);
    expect(result.totals).toEqual({ 0: 26, 1: 6, 2: -16, 3: -16 });
    expect(result.scoreBreakdowns).toEqual({
      0: { pattern: 26, ji: 0, gang: 0, total: 26 },
      1: { pattern: 6, ji: 0, gang: 0, total: 6 },
      2: { pattern: -16, ji: 0, gang: 0, total: -16 },
      3: { pattern: -16, ji: 0, gang: 0, total: -16 },
    });
  });
});

describe('fullSettlement - 完整结算流程', () => {
  it('无鸡小牌仅自摸结算素瓜豆，点炮胡不结算', () => {
    const players = makePlayers();
    const zeroScores: Record<PlayerId, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };
    const tingStatus: Record<PlayerId, boolean> = { 0: true, 1: true, 2: true, 3: true };

    const selfDraw = fullSettlement(
      players, 0, 'zimo', undefined,
      ['normal'], [], zeroScores, zeroScores, tingStatus, undefined, JIAN_GANG_THREE_SCORING,
    );
    const dianPao = fullSettlement(
      players, 0, 'dianpao', 1,
      ['normal'], [], zeroScores, zeroScores, tingStatus, undefined, JIAN_GANG_THREE_SCORING,
    );

    expect(selfDraw.isSuGuaDou).toBe(true);
    expect(selfDraw.finalPatternScore).toBe(6);
    expect(dianPao.isSuGuaDou).toBe(false);
    expect(dianPao.finalPatternScore).toBe(3);
    expect(dianPao.scoreBreakdowns[1].pattern).toBe(-3);
  });

  it('一炮多响的无鸡小牌均不结算素瓜豆', () => {
    const players = makePlayers();
    const zeroScores: Record<PlayerId, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };
    const tingStatus: Record<PlayerId, boolean> = { 0: true, 1: true, 2: true, 3: true };

    const result = multiHuSettlement(
      players,
      [
        { playerId: 0, patterns: ['normal'], specialHu: [] },
        { playerId: 1, patterns: ['normal'], specialHu: [] },
      ],
      3,
      zeroScores,
      zeroScores,
      tingStatus,
      { winningCard: w(5), isSelfDraw: false }, JIAN_GANG_THREE_SCORING,
    );

    expect(result.huDetails?.[0]?.isSuGuaDou).toBe(false);
    expect(result.huDetails?.[0]?.finalPatternScore).toBe(3);
    expect(result.huDetails?.[1]?.isSuGuaDou).toBe(false);
    expect(result.huDetails?.[1]?.finalPatternScore).toBe(3);
  });

  it('根据弃牌认领记录自动把责任鸡差额接入逐对结算', () => {
    const players = makePlayers();
    players[0].discardHistory = [t(1)];
    players[1].pengArea = [t(1), t(1), t(1)];

    const result = fullSettlement(
      players,
      1,
      'zimo',
      undefined,
      ['normal'],
      [],
      { 0: 0, 1: 3, 2: 0, 3: 0 },
      { 0: 0, 1: 0, 2: 0, 3: 0 },
      { 0: true, 1: true, 2: false, 3: false },
      {
        winningCard: w(5),
        fanPaiJi: w(9),
        isSelfDraw: true,
        discardRecords: [{
          playerId: 0,
          card: t(1),
          claimedBy: 1,
          claimType: 'peng',
        }],
      }, JIAN_GANG_THREE_SCORING,
    );

    expect(result.pairResults.find(pair => pair.from === 0 && pair.to === 1)?.amount).toBe(8);
    expect(result.pairResults.find(pair => pair.from === 2 && pair.to === 1)?.amount).toBe(6);
    expect(result.scoreBreakdowns[1].ji).toBe(11);
  });

  it('携带翻牌鸡和四名玩家最终牌面，点炮胡牌张补入胡牌者手牌', () => {
    const players = makePlayers();
    players[1].hand = [w(7), w(3)];
    players[1].pengArea = [t(4), t(4), t(4)];
    players[1].discardHistory = [t(1), T(9), w(2)];
    players[2].gangArea = [{
      type: 'ming',
      cards: [T(6), T(6), T(6), T(6)],
      fromPlayer: 3,
    }];

    const result = fullSettlement(
      players,
      1,
      'dianpao',
      3,
      ['normal'],
      [],
      { 0: 0, 1: 0, 2: 0, 3: 0 },
      { 0: 0, 1: 0, 2: 3, 3: 0 },
      { 0: false, 1: true, 2: false, 3: false },
      {
        winningCard: w(5),
        flippedCard: T(8),
        fanPaiJi: T(9),
        isSelfDraw: false,
      },
    );

    expect(result.flippedCard).toEqual(T(8));
    expect(result.fanPaiJi).toEqual(T(9));
    expect(result.playerCards[1]).toMatchObject({
      hand: [w(3), w(5), w(7)],
      pengArea: [t(4), t(4), t(4)],
      revealedJi: [],
    });
    expect(result.playerCards[2].gangArea).toEqual([
      { type: 'ming', cards: [T(6), T(6), T(6), T(6)], fromPlayer: 3 },
    ]);
  });
});

describe('createSettlementPlayerCards', () => {
  it('被碰杠取得的责任鸡不再显示在打出者的明牌鸡中', () => {
    const players = makePlayers();
    players[0].discardHistory = [t(1)];
    players[1].pengArea = [t(1), t(1), t(1)];

    const cards = createSettlementPlayerCards(players, undefined, w(9), [{
      playerId: 0,
      card: t(1),
      claimedBy: 1,
      claimType: 'peng',
    }]);

    expect(cards[0].revealedJi).toEqual([]);
    expect(cards[1].pengArea).toEqual([t(1), t(1), t(1)]);
  });

  it('全桌每种常鸡只标记第一张为冲锋鸡', () => {
    const players = makePlayers();
    const cards = createSettlementPlayerCards(players, undefined, w(9), [
      { playerId: 2, card: t(1) },
      { playerId: 0, card: t(1) },
      { playerId: 1, card: T(8) },
      { playerId: 3, card: T(8) },
    ]);

    expect(cards[2].revealedJi).toEqual([
      { card: t(1), isChongFengJi: true },
    ]);
    expect(cards[0].revealedJi).toEqual([
      { card: t(1), isChongFengJi: false },
    ]);
    expect(cards[1].revealedJi).toEqual([
      { card: T(8), isChongFengJi: true },
    ]);
    expect(cards[3].revealedJi).toEqual([
      { card: T(8), isChongFengJi: false },
    ]);
  });

  it('关闭冲锋责任鸡后仍展示常鸡，但不再标记冲锋鸡', () => {
    const players = makePlayers();
    const cards = createSettlementPlayerCards(
      players,
      undefined,
      undefined,
      [{ playerId: 0, card: t(1) }],
      [t(1), T(8)],
      false,
    );
    expect(cards[0].revealedJi).toEqual([{ card: t(1), isChongFengJi: false }]);
  });

  it('返回不会反向修改引擎玩家状态的牌面副本', () => {
    const players = makePlayers();
    players[1].hand = [w(3)];
    players[1].pengArea = [t(4), t(4), t(4)];
    players[1].discardHistory = [t(1), T(9), w(2)];

    const cards = createSettlementPlayerCards(players, undefined, T(9), [
      { playerId: 1, card: t(1) },
      { playerId: 1, card: T(9) },
      { playerId: 1, card: w(2) },
    ]);
    cards[1].hand[0].rank = 9;
    cards[1].pengArea.pop();
    cards[1].revealedJi.push({ card: w(9), isChongFengJi: false });

    expect(players[1].hand).toEqual([w(3)]);
    expect(players[1].pengArea).toEqual([t(4), t(4), t(4)]);
    expect(players[1].discardHistory).toEqual([t(1), T(9), w(2)]);
  });
});
