import { describe, expect, it, vi } from 'vitest';
import {
  MAHJONG_AGENT_PROTOCOL_VERSION,
  type AgentDecisionRequest,
  type AgentDecisionResponse,
} from '@engine/agent/types';
import type { DecisionSnapshot } from '@engine/types/snapshot';
import { AgentOrchestrator } from './AgentOrchestrator';
import type { AgentClient } from './agentClient';

function snapshot(): DecisionSnapshot {
  return {
    snapshotVersion: 2,
    decisionId: 9,
    playerId: 1,
    dealer: 0,
    currentPlayer: 1,
    phase: 'discard',
    turnCount: 4,
    wallRemaining: 56,
    self: {
      id: 1,
      hand: [
        { suit: 'wan', rank: 1 }, { suit: 'wan', rank: 2 }, { suit: 'wan', rank: 3 },
        { suit: 'wan', rank: 4 }, { suit: 'wan', rank: 5 }, { suit: 'wan', rank: 6 },
        { suit: 'tiao', rank: 2 }, { suit: 'tiao', rank: 3 }, { suit: 'tiao', rank: 4 },
        { suit: 'tong', rank: 2 }, { suit: 'tong', rank: 3 }, { suit: 'tong', rank: 4 },
        { suit: 'tong', rank: 8 }, { suit: 'tong', rank: 9 },
      ],
      pengArea: [], gangArea: [], isBaoTing: false, hasBaoTing: false, hasTongXingZheng: false,
    },
    opponents: [0, 2, 3].map(id => ({
      id: id as 0 | 2 | 3,
      handCount: 13,
      pengArea: [], gangArea: [], isBaoTing: false, hasBaoTing: false, hasTongXingZheng: false,
    })),
    discardsByPlayer: { 0: [], 1: [], 2: [], 3: [] },
    decisionContext: { kind: 'self_turn', drawnCard: { suit: 'tong', rank: 9 } },
    availableActions: [
      { type: 'discard', card: { suit: 'tong', rank: 8 } },
      { type: 'discard', card: { suit: 'tong', rank: 9 } },
    ],
  };
}

function response(request: AgentDecisionRequest, actionId: string): AgentDecisionResponse {
  return {
    protocolVersion: MAHJONG_AGENT_PROTOCOL_VERSION,
    requestId: request.requestId,
    sessionId: request.sessionId,
    decisionId: request.decisionId,
    playerId: request.playerId,
    actionId,
    confidence: 0.8,
    reasonCode: 'TEST',
    rationale: '测试选择',
    model: 'fake',
    decisionMode: request.strategy.decisionMode ?? 'agent',
    algorithmRuleSet: request.strategy.decisionMode === 'algorithm'
      ? request.strategy.algorithmRuleSet ?? 'guizhou'
      : null,
    latencyMs: 1,
  };
}

describe('AgentOrchestrator', () => {
  it('将合法 actionId 映射回原始动作', async () => {
    const client: AgentClient = {
      decide: vi.fn(async request => response(request, 'a1')),
    };
    const orchestrator = new AgentOrchestrator(client, {
      sessionId: 's1',
      strategyForPlayer: () => ({ profile: 'balanced' }),
    });
    const result = await orchestrator.decide(snapshot(), new AbortController().signal);
    expect(result).toMatchObject({ actionId: 'a1', source: 'model', attempts: 1 });
    expect(result.action).toEqual({ type: 'discard', card: { suit: 'tong', rank: 9 } });
  });

  it('响应阶段允许模型在碰与过之间返回碰牌动作', async () => {
    const claimSnapshot: DecisionSnapshot = {
      ...snapshot(),
      phase: 'response',
      currentPlayer: 2,
      decisionContext: {
        kind: 'discard_response',
        discard: { playerId: 2, card: { suit: 'wan', rank: 3 } },
      },
      availableActions: [
        {
          type: 'peng',
          discard: { suit: 'wan', rank: 3 },
          respondingTo: { playerId: 2, card: { suit: 'wan', rank: 3 } },
        },
        { type: 'pass' },
      ],
    };
    const client: AgentClient = {
      decide: vi.fn(async request => response(request, 'a0')),
    };
    const orchestrator = new AgentOrchestrator(client, {
      sessionId: 's1',
      strategyForPlayer: () => ({ profile: 'balanced' }),
    });

    const result = await orchestrator.decide(claimSnapshot, new AbortController().signal);

    expect(result).toMatchObject({ actionId: 'a0', source: 'model', attempts: 1 });
    expect(result.action.type).toBe('peng');
  });

  it('反馈非法动作并请求重新决策', async () => {
    const requests: AgentDecisionRequest[] = [];
    const client: AgentClient = {
      decide: vi.fn(async request => {
        requests.push(request);
        return response(request, request.attempt === 1 ? 'bad' : 'a0');
      }),
    };
    const orchestrator = new AgentOrchestrator(client, {
      sessionId: 's1',
      strategyForPlayer: () => ({ profile: 'conservative' }),
    });
    const result = await orchestrator.decide(snapshot(), new AbortController().signal);
    expect(result).toMatchObject({ actionId: 'a0', source: 'model', attempts: 2 });
    expect(requests[1].previousRejection).toMatchObject({
      actionId: 'bad', code: 'ACTION_ID_NOT_FOUND', legalActionIds: ['a0', 'a1'],
    });
  });

  it('旧服务返回保留第三门的动作时，客户端仍优先清门', async () => {
    const s = snapshot();
    s.gameRules = { mode: 'standard', allowedSuits: ['wan', 'tiao', 'tong'], missingSuit: true };
    s.self.hand = s.self.hand.filter(card => card.suit !== 'tong' || card.rank === 9);
    s.availableActions = [
      { type: 'discard', card: { suit: 'wan', rank: 1 } },
      { type: 'discard', card: { suit: 'tong', rank: 9 } },
    ];
    const client: AgentClient = { decide: vi.fn(async request => response(request, 'a0')) };
    const orchestrator = new AgentOrchestrator(client, {
      sessionId: 's1', strategyForPlayer: () => ({ profile: 'conservative' }), maxAttempts: 1,
    });
    const result = await orchestrator.decide(s, new AbortController().signal);
    expect(result).toMatchObject({ actionId: 'a1', source: 'fallback' });
  });

  it('连续失败后使用确定性兜底', async () => {
    const client: AgentClient = {
      decide: vi.fn(async () => { throw new Error('offline'); }),
    };
    const orchestrator = new AgentOrchestrator(client, {
      sessionId: 's1',
      strategyForPlayer: () => ({ profile: 'conservative' }),
      maxAttempts: 2,
    });
    const result = await orchestrator.decide(snapshot(), new AbortController().signal);
    expect(result.source).toBe('fallback');
    expect(result.attempts).toBe(2);
    expect(snapshot().availableActions).toContainEqual(result.action);
  });

  it('识别算法服务返回并保留算法来源', async () => {
    const client: AgentClient = {
      decide: vi.fn(async request => response(request, 'a0')),
    };
    const orchestrator = new AgentOrchestrator(client, {
      sessionId: 's1',
      strategyForPlayer: () => ({
        profile: 'conservative',
        decisionMode: 'algorithm',
        algorithmRuleSet: 'guizhou',
      }),
    });

    const result = await orchestrator.decide(snapshot(), new AbortController().signal);

    expect(result).toMatchObject({ actionId: 'a0', source: 'algorithm' });
    expect(result.response?.algorithmRuleSet).toBe('guizhou');
  });

  it('客户端接受 Agent 放弃可选自摸并按合法弃牌继续', async () => {
    const winning: DecisionSnapshot = {
      ...snapshot(),
      availableActions: [
        { type: 'discard', card: { suit: 'tong', rank: 9 } },
        { type: 'hu', card: { suit: 'tong', rank: 9 }, source: 'self_draw' },
      ],
    };
    const requests: AgentDecisionRequest[] = [];
    const client: AgentClient = {
      decide: vi.fn(async request => {
        requests.push(request);
        return response(request, request.attempt === 1 ? 'a0' : 'a1');
      }),
    };
    const orchestrator = new AgentOrchestrator(client, {
      sessionId: 's1',
      strategyForPlayer: () => ({ profile: 'high_variance' }),
    });
    const result = await orchestrator.decide(winning, new AbortController().signal);
    expect(result.action.type).toBe('discard');
    expect(requests).toHaveLength(1);
  });
});
