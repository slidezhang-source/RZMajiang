import { describe, expect, it } from 'vitest';
import { createAgentDecisionRequest } from '../../Engine/agent/protocol';
import { GUIZHOU_BALANCED_VERSION, type AgentDecisionRequest, type AgentStrategyProfile } from '../../Engine/agent/types';
import type { Card } from '../../Engine/types/card';
import type { DecisionSnapshot } from '../../Engine/types/snapshot';
import {
  decideGuizhou,
  GUIZHOU_ALGORITHM_VERSION,
  GUIZHOU_CONSERVATIVE_V2_VERSION,
  GUIZHOU_CONSERVATIVE_V3_VERSION,
  GUIZHOU_HIGH_VARIANCE_V2_VERSION,
} from './guizhou';
import { balancedAttack } from './guizhou-balanced';
import { conservativeTileDanger } from './guizhou-v3';

const tiao1: Card = { suit: 'tiao', rank: 1 };
const tong5: Card = { suit: 'tong', rank: 5 };
const tong9: Card = { suit: 'tong', rank: 9 };

describe('逻辑麻将决策算法', () => {
  it('均衡在早期保留清一色机会，收官时优先有效进张', () => {
    const wan = (rank: number): Card => ({ suit: 'wan', rank });
    const hand = [1, 1, 2, 3, 4, 5, 5, 6, 7, 8, 9].map(wan).concat([tong5, tong9, tiao1]);
    const snapshot = makeSnapshot(hand, [
      { type: 'discard', card: wan(8) }, { type: 'discard', card: tong9 },
    ]);
    const choose = () => {
      const request = makeRequest(snapshot, 'balanced');
      request.candidates.forEach((candidate, i) => Object.assign(candidate.features, {
        shantenAfter: 1, isTingAfter: false, ukeireKinds: 3, ukeireRemaining: i ? 8 : 12,
      }));
      return decideGuizhou(request).actionId;
    };
    expect(choose()).toBe('a1');
    const early = balancedAttack(snapshot);
    const weakHand = [1, 3, 6, 9].flatMap(rank => (['wan', 'tong', 'tiao'] as const)
      .map(suit => ({ rank, suit }))).concat([wan(5), tong5]);
    expect(balancedAttack(makeSnapshot(weakHand, []))).toBeLessThan(early);
    snapshot.wallRemaining = 25;
    const middle = balancedAttack(snapshot);
    snapshot.wallRemaining = 2;
    expect(early).toBeGreaterThan(middle);
    expect(middle).toBeGreaterThan(balancedAttack(snapshot));
    expect(choose()).toBe('a0');
  });

  it('V3 接受碰后弃牌可立即上听的真实手牌', () => {
    const w = (rank: number): Card => ({ suit: 'wan', rank });
    const T = (rank: number): Card => ({ suit: 'tong', rank });
    const snapshot = makeSnapshot([w(1), w(2), w(3), w(4), w(5), w(6),
      tiao1, tiao1, T(5), T(6), T(8), T(8), T(9)], [
      { type: 'pass' }, { type: 'peng', discard: tiao1, respondingTo: { playerId: 3, card: tiao1 } },
    ]);
    snapshot.phase = 'response';
    snapshot.decisionContext = { kind: 'discard_response', discard: { playerId: 3, card: tiao1 } };
    snapshot.discardsByPlayer[3] = [tiao1];
    const request = makeRequest(snapshot, 'conservative');
    request.strategy.strategyVersion = GUIZHOU_CONSERVATIVE_V3_VERSION;
    expect(decideGuizhou(request).actionId).toBe('a1');
  });

  it('V3 始终接受合法胡牌', () => {
    const request = makeRequest(makeSnapshot([tong5, tong5], [
      { type: 'discard', card: tong5 }, { type: 'hu', card: tong5, source: 'self_draw' },
    ]), 'conservative');
    request.strategy.strategyVersion = GUIZHOU_CONSERVATIVE_V3_VERSION;
    expect(decideGuizhou(request)).toMatchObject({ actionId: 'a1', reasonCode: 'WIN_AVAILABLE' });
  });
  it('V3 不为大量远期进张放弃减少一向听，且版本隔离', () => {
    const request = makeRequest(makeSnapshot([tiao1, tong5, tong9], [
      { type: 'discard', card: tiao1 }, { type: 'discard', card: tong9 },
    ]), 'conservative');
    request.strategy.strategyVersion = GUIZHOU_CONSERVATIVE_V3_VERSION;
    for (const [i, c] of request.candidates.entries()) Object.assign(c.features, {
      shantenAfter: i + 1, isTingAfter: false, waitKindsAfter: 0, waitRemainingAfter: 0,
      ukeireKinds: i ? 20 : 2, ukeireRemaining: i ? 70 : 8,
    });
    expect(decideGuizhou(request)).toMatchObject({ actionId: 'a0', model: GUIZHOU_CONSERVATIVE_V3_VERSION });
    request.strategy.profile = 'balanced';
    expect(decideGuizhou(request).model).toBe(GUIZHOU_BALANCED_VERSION);
  });

  it('V3 等向听时偏好有效宽听，不奖励大牌潜力', () => {
    const request = makeRequest(makeSnapshot([tiao1, tong5, tong9], [
      { type: 'discard', card: tiao1 }, { type: 'discard', card: tong9 },
    ]), 'conservative');
    request.strategy.strategyVersion = GUIZHOU_CONSERVATIVE_V3_VERSION;
    request.candidates.forEach((c, i) => Object.assign(c.features, {
      shantenAfter: 0, isTingAfter: true, waitKindsAfter: i ? 1 : 3,
      waitRemainingAfter: i ? 1 : 8, ukeireKinds: 0, ukeireRemaining: 0,
    }));
    expect(decideGuizhou(request).actionId).toBe('a0');
  });

  it('V3 的逐张风险使用可见牌且不把曾打过当作绝对安全', () => {
    const snapshot = makeSnapshot([tong5, tong9], []);
    snapshot.opponents[0].isBaoTing = true;
    snapshot.discardsByPlayer[1] = [tong9, tong9];
    expect(conservativeTileDanger(snapshot, tong9)).toBeLessThan(conservativeTileDanger(snapshot, tong5));
    expect(conservativeTileDanger(snapshot, tong9)).toBeGreaterThan(0);
  });
  it('贵州算法把合法胡牌作为最高硬约束', () => {
    const snapshot = makeSnapshot([tong5, tong5], [
      { type: 'discard', card: tong5 },
      { type: 'hu', card: tong5, source: 'self_draw' },
    ]);
    const request = makeRequest(snapshot, 'balanced');

    expect(decideGuizhou(request)).toMatchObject({ actionId: 'a1', reasonCode: 'WIN_AVAILABLE' });
  });

  it('贵州算法主动选择合法报听', () => {
    const hand: Card[] = [
      { suit: 'wan', rank: 1 }, { suit: 'wan', rank: 2 }, { suit: 'wan', rank: 3 },
      { suit: 'wan', rank: 4 }, { suit: 'wan', rank: 5 }, { suit: 'wan', rank: 6 },
      { suit: 'wan', rank: 7 }, { suit: 'wan', rank: 8 }, { suit: 'wan', rank: 9 },
      { suit: 'tiao', rank: 1 }, { suit: 'tiao', rank: 2 }, { suit: 'tiao', rank: 3 },
      tong5, tong5,
    ];
    const snapshot = makeSnapshot(hand, [
      { type: 'discard', card: tong5 },
      { type: 'bao_ting', card: tong5 },
    ]);

    expect(decideGuizhou(makeRequest(snapshot, 'conservative'))).toMatchObject({
      actionId: 'a1',
      reasonCode: 'GUIZHOU_BAO_TING',
    });
  });

  it('贵州保守算法在未听牌时避开非必要冲鸡', () => {
    const hand: Card[] = [
      { suit: 'wan', rank: 1 }, { suit: 'wan', rank: 2 }, { suit: 'wan', rank: 4 },
      { suit: 'wan', rank: 6 }, { suit: 'wan', rank: 8 },
      tiao1, { suit: 'tiao', rank: 3 }, { suit: 'tiao', rank: 5 },
      { suit: 'tiao', rank: 7 }, { suit: 'tiao', rank: 9 },
      { suit: 'tong', rank: 2 }, { suit: 'tong', rank: 4 }, { suit: 'tong', rank: 6 },
      tong9,
    ];
    const request = makeRequest(makeSnapshot(hand, [
      { type: 'discard', card: tiao1 },
      { type: 'discard', card: tong9 },
    ]), 'conservative');

    expect(decideGuizhou(request).actionId).toBe('a1');
  });

  it('贵州保守 V2 只在能明显加速时接受未听牌冲鸡', () => {
    const snapshot = makeSnapshot([
      { suit: 'wan', rank: 1 }, { suit: 'wan', rank: 2 }, { suit: 'wan', rank: 4 },
      { suit: 'wan', rank: 6 }, { suit: 'wan', rank: 8 },
      tiao1, { suit: 'tiao', rank: 3 }, { suit: 'tiao', rank: 5 },
      { suit: 'tiao', rank: 7 }, { suit: 'tiao', rank: 9 },
      { suit: 'tong', rank: 2 }, { suit: 'tong', rank: 4 }, { suit: 'tong', rank: 6 },
      tong9,
    ], [
      { type: 'discard', card: tiao1 },
      { type: 'discard', card: tong9 },
    ]);
    const v1 = makeRequest(snapshot, 'conservative');
    setDiscardProjection(v1.candidates[0], {
      shantenAfter: 1,
      ukeireKinds: 6,
      ukeireRemaining: 20,
      wouldChargeChicken: true,
      earlyChargeChickenValue: 0.8,
      tileRisk: 0.25,
      variance: 0.8,
    });
    setDiscardProjection(v1.candidates[1], {
      shantenAfter: 2,
      ukeireKinds: 8,
      ukeireRemaining: 28,
      wouldChargeChicken: false,
      earlyChargeChickenValue: 0,
      tileRisk: 0,
      variance: 0.2,
    });
    const v2 = {
      ...v1,
      strategy: {
        ...v1.strategy,
        strategyVersion: GUIZHOU_CONSERVATIVE_V2_VERSION,
      },
    };

    expect(decideGuizhou(v1)).toMatchObject({
      actionId: 'a1',
      model: GUIZHOU_ALGORITHM_VERSION,
    });
    expect(decideGuizhou(v2)).toMatchObject({
      actionId: 'a0',
      model: GUIZHOU_CONSERVATIVE_V2_VERSION,
    });
  });

  it('贵州保守 V2 不会被其他策略误启用', () => {
    const request = makeRequest(
      makeSnapshot([tiao1, tong5, tong9], [
        { type: 'discard', card: tiao1 },
        { type: 'discard', card: tong9 },
      ]),
      'balanced',
    );
    request.strategy.strategyVersion = GUIZHOU_CONSERVATIVE_V2_VERSION;

    expect(decideGuizhou(request).model).toBe(GUIZHOU_BALANCED_VERSION);
  });

  it('贵州保守 V2 接受不破坏听牌且能取得通行证的杠', () => {
    const hand: Card[] = [
      tong5, tong5, tong5, tong5,
      { suit: 'wan', rank: 1 }, { suit: 'wan', rank: 2 }, { suit: 'wan', rank: 3 },
      { suit: 'wan', rank: 4 }, { suit: 'wan', rank: 5 }, { suit: 'wan', rank: 6 },
      { suit: 'wan', rank: 7 }, { suit: 'wan', rank: 8 }, { suit: 'wan', rank: 9 },
      tiao1,
    ];
    const snapshot = makeSnapshot(hand, [
      { type: 'discard', card: tiao1 },
      { type: 'an_gang', cards: [tong5, tong5, tong5, tong5] },
    ]);
    const v1 = makeRequest(snapshot, 'conservative');
    v1.candidates[1].features.opponentPressure = 0.5;
    const v2 = {
      ...v1,
      strategy: {
        ...v1.strategy,
        strategyVersion: GUIZHOU_CONSERVATIVE_V2_VERSION,
      },
    };

    expect(decideGuizhou(v2)).toMatchObject({
      actionId: 'a1',
      reasonCode: 'GUIZHOU_GANG_PASSPORT',
      model: GUIZHOU_CONSERVATIVE_V2_VERSION,
    });
  });

  it('赌狗 V2 默认启用，并优先保留七对骨架', () => {
    const w = (rank: number): Card => ({ suit: 'wan', rank });
    const t9: Card = { suit: 'tiao', rank: 9 };
    const hand = [
      w(1), w(1), w(2), w(2), w(3), w(3), w(4), w(4),
      w(5), w(5), w(6), w(6), t9, tong9,
    ];
    const request = makeRequest(makeSnapshot(hand, [
      { type: 'discard', card: w(1) },
      { type: 'discard', card: tong9 },
    ]), 'high_variance');
    request.candidates.forEach(candidate => Object.assign(candidate.features, {
      shantenAfter: 1,
      isTingAfter: false,
      waitKindsAfter: 0,
      waitRemainingAfter: 0,
      ukeireKinds: 4,
      ukeireRemaining: 12,
    }));

    expect(decideGuizhou(request)).toMatchObject({
      actionId: 'a1',
      model: GUIZHOU_HIGH_VARIANCE_V2_VERSION,
    });
  });

  it('赌狗 V2 把合法报听视为大牌并优先锁定', () => {
    const hand: Card[] = [
      { suit: 'wan', rank: 1 }, { suit: 'wan', rank: 2 }, { suit: 'wan', rank: 3 },
      { suit: 'wan', rank: 4 }, { suit: 'wan', rank: 5 }, { suit: 'wan', rank: 6 },
      { suit: 'wan', rank: 7 }, { suit: 'wan', rank: 8 }, { suit: 'wan', rank: 9 },
      { suit: 'tiao', rank: 1 }, { suit: 'tiao', rank: 2 }, { suit: 'tiao', rank: 3 },
      tong5, tong5,
    ];
    const request = makeRequest(makeSnapshot(hand, [
      { type: 'discard', card: tong5 },
      { type: 'bao_ting', card: tong5 },
    ]), 'high_variance');

    expect(decideGuizhou(request)).toMatchObject({
      actionId: 'a1',
      reasonCode: 'GUIZHOU_V2_BIG_HAND_BAO_TING',
      model: GUIZHOU_HIGH_VARIANCE_V2_VERSION,
    });
  });

  it('相同快照和策略产生稳定结果', () => {
    const snapshot = makeSnapshot([tiao1, tong5, tong9], [
      { type: 'discard', card: tiao1 },
      { type: 'discard', card: tong5 },
      { type: 'discard', card: tong9 },
    ]);
    const request = makeRequest(snapshot, 'balanced');
    expect(decideGuizhou(request)).toEqual(decideGuizhou(request));
  });
});

function makeRequest(
  snapshot: DecisionSnapshot,
  profile: AgentStrategyProfile,
): AgentDecisionRequest {
  return createAgentDecisionRequest({
    requestId: 'algorithm-test',
    sessionId: 'session-test',
    snapshot,
    strategy: { profile, decisionMode: 'algorithm', algorithmRuleSet: 'guizhou' },
  });
}

function setDiscardProjection(
  candidate: AgentDecisionRequest['candidates'][number],
  values: Pick<
    AgentDecisionRequest['candidates'][number]['features'],
    | 'shantenAfter'
    | 'ukeireKinds'
    | 'ukeireRemaining'
    | 'wouldChargeChicken'
    | 'earlyChargeChickenValue'
    | 'tileRisk'
    | 'variance'
  >,
): void {
  Object.assign(candidate.features, values, {
    isTingAfter: false,
    waitKindsAfter: 0,
    waitRemainingAfter: 0,
    opponentPressure: 0,
  });
}

function makeSnapshot(
  hand: Card[],
  availableActions: DecisionSnapshot['availableActions'],
): DecisionSnapshot {
  return {
    snapshotVersion: 2,
    decisionId: 1,
    playerId: 0,
    dealer: 0,
    currentPlayer: 0,
    phase: 'discard',
    turnCount: 1,
    wallRemaining: 67,
    self: {
      id: 0,
      hand,
      pengArea: [],
      gangArea: [],
      isBaoTing: false,
      hasBaoTing: false,
      hasTongXingZheng: false,
    },
    opponents: [1, 2, 3].map(id => ({
      id: id as 1 | 2 | 3,
      handCount: 13,
      pengArea: [],
      gangArea: [],
      isBaoTing: false,
      hasBaoTing: false,
      hasTongXingZheng: false,
    })),
    discardsByPlayer: { 0: [], 1: [], 2: [], 3: [] },
    decisionContext: { kind: 'self_turn', drawnCard: hand.at(-1) ?? null },
    availableActions,
  };
}
