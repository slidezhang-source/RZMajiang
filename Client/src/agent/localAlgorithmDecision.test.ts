import { describe, expect, it } from 'vitest';
import { GUIZHOU_CONSERVATIVE_V3_VERSION } from '@engine/agent/types';
import type { DecisionSnapshot } from '@engine/types/snapshot';
import { decideWithLocalAlgorithm } from './localAlgorithmDecision';

function snapshot(): DecisionSnapshot {
  return {
    snapshotVersion: 2,
    decisionId: 17,
    playerId: 2,
    dealer: 0,
    currentPlayer: 2,
    phase: 'discard',
    turnCount: 3,
    wallRemaining: 62,
    self: {
      id: 2,
      hand: [
        { suit: 'wan', rank: 1 }, { suit: 'wan', rank: 2 }, { suit: 'wan', rank: 3 },
        { suit: 'wan', rank: 4 }, { suit: 'wan', rank: 5 }, { suit: 'wan', rank: 6 },
        { suit: 'tiao', rank: 2 }, { suit: 'tiao', rank: 3 }, { suit: 'tiao', rank: 4 },
        { suit: 'tong', rank: 2 }, { suit: 'tong', rank: 3 }, { suit: 'tong', rank: 4 },
        { suit: 'tong', rank: 8 }, { suit: 'tong', rank: 9 },
      ],
      pengArea: [],
      gangArea: [],
      isBaoTing: false,
      hasBaoTing: false,
      hasTongXingZheng: false,
    },
    opponents: [0, 1, 3].map(id => ({
      id: id as 0 | 1 | 3,
      handCount: 13,
      pengArea: [],
      gangArea: [],
      isBaoTing: false,
      hasBaoTing: false,
      hasTongXingZheng: false,
    })),
    discardsByPlayer: { 0: [], 1: [], 2: [], 3: [] },
    decisionContext: { kind: 'self_turn', drawnCard: { suit: 'tong', rank: 9 } },
    availableActions: [
      { type: 'discard', card: { suit: 'tong', rank: 8 } },
      { type: 'discard', card: { suit: 'tong', rank: 9 } },
    ],
  };
}

describe('H5 本地逻辑决策', () => {
  it('默认 conservative 配置实际执行贵州保守 V3', () => {
    const result = decideWithLocalAlgorithm(snapshot(), {
      profile: 'conservative',
      decisionMode: 'algorithm',
      algorithmRuleSet: 'guizhou',
    }, 'local-game');

    expect(result.source).toBe('algorithm');
    expect(result.response).toMatchObject({
      model: GUIZHOU_CONSERVATIVE_V3_VERSION,
      strategyVersion: GUIZHOU_CONSERVATIVE_V3_VERSION,
      decisionMode: 'algorithm',
      algorithmRuleSet: 'guizhou',
    });
  });
});
