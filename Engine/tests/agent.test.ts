import { describe, expect, it } from 'vitest';
import { chooseFallbackCandidate } from '../agent/fallback';
import { createAgentCandidates } from '../agent/protocol';
import type { Card } from '../types/card';
import type { DecisionSnapshot } from '../types/snapshot';

const tiao1: Card = { suit: 'tiao', rank: 1 };
const tong8: Card = { suit: 'tong', rank: 8 };
const tong9: Card = { suit: 'tong', rank: 9 };

function makeSnapshot(hand: Card[], availableActions: DecisionSnapshot['availableActions']): DecisionSnapshot {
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
    decisionContext: { kind: 'self_turn', drawnCard: tong9 },
    availableActions,
  };
}

describe('麻将 Agent 共享策略', () => {
  it('候选 actionId 和指纹稳定且与动作一一对应', () => {
    const snapshot = makeSnapshot([tiao1, tong8], [
      { type: 'discard', card: tiao1 },
      { type: 'discard', card: tong8 },
    ]);
    const first = createAgentCandidates(snapshot);
    const second = createAgentCandidates(snapshot);
    expect(first.map(candidate => candidate.actionId)).toEqual(['a0', 'a1']);
    expect(first.map(candidate => candidate.fingerprint)).toEqual(second.map(candidate => candidate.fingerprint));
  });

  it('所有策略在可以胡时都优先胡', () => {
    const snapshot = makeSnapshot([tong8, tong9], [
      { type: 'discard', card: tong9 },
      { type: 'hu', card: tong9, source: 'self_draw' },
    ]);
    for (const profile of ['conservative', 'balanced', 'high_variance'] as const) {
      expect(chooseFallbackCandidate(snapshot, profile).action.type).toBe('hu');
    }
  });

  it('保守型未听牌时避开不必要的冲鸡', () => {
    const hand: Card[] = [
      { suit: 'wan', rank: 1 }, { suit: 'wan', rank: 2 }, { suit: 'wan', rank: 4 },
      { suit: 'wan', rank: 6 }, { suit: 'wan', rank: 8 },
      { suit: 'tiao', rank: 1 }, { suit: 'tiao', rank: 3 }, { suit: 'tiao', rank: 5 },
      { suit: 'tiao', rank: 7 }, { suit: 'tiao', rank: 9 },
      { suit: 'tong', rank: 2 }, { suit: 'tong', rank: 4 }, { suit: 'tong', rank: 6 },
      { suit: 'tong', rank: 9 },
    ];
    const snapshot = makeSnapshot(hand, [
      { type: 'discard', card: tiao1 },
      { type: 'discard', card: tong9 },
    ]);
    const candidates = createAgentCandidates(snapshot);
    expect(candidates[0].features).toMatchObject({ wouldChargeChicken: true, isTingAfter: false });
    expect(chooseFallbackCandidate(snapshot, 'conservative', candidates).action).toEqual({
      type: 'discard', card: tong9,
    });
  });

  it('响应阶段兜底会按策略在碰杠和过之间做决策', () => {
    const base = makeSnapshot([tiao1, tiao1], []);
    const snapshot: DecisionSnapshot = {
      ...base,
      phase: 'response',
      currentPlayer: 2,
      decisionContext: { kind: 'discard_response', discard: { playerId: 2, card: tiao1 } },
      availableActions: [
        { type: 'ming_gang', discard: tiao1, respondingTo: { playerId: 2, card: tiao1 } },
        { type: 'peng', discard: tiao1, respondingTo: { playerId: 2, card: tiao1 } },
        { type: 'pass' },
      ],
    };
    expect(chooseFallbackCandidate(snapshot, 'conservative').action.type).toBe('pass');
    expect(chooseFallbackCandidate(snapshot, 'balanced').action.type).toBe('ming_gang');
    expect(chooseFallbackCandidate(snapshot, 'high_variance').action.type).toBe('ming_gang');
  });

  it('保守策略在同一弃牌可直接报听时选择报听', () => {
    const tong5: Card = { suit: 'tong', rank: 5 };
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

    expect(chooseFallbackCandidate(snapshot, 'conservative').action).toEqual({
      type: 'bao_ting', card: tong5,
    });
  });
});
