import { describe, expect, it, vi } from 'vitest';
import { createAgentDecisionRequest } from '../Engine/agent/protocol';
import type { Card } from '../Engine/types/card';
import type { DecisionSnapshot } from '../Engine/types/snapshot';
import type { AgentServiceConfig } from './config';
import { MahjongDecisionService } from './decisionService';
import type { ModelProvider } from './provider';
import type { RulesMemory } from './prompt';

const config: AgentServiceConfig = {
  host: '127.0.0.1',
  port: 8787,
  provider: 'deepseek',
  baseUrl: 'https://api.deepseek.com/anthropic',
  model: 'deepseek-test',
  apiKey: undefined,
  maxRequestBytes: 1024,
};
const rules: RulesMemory = { text: '贵州测试规则', version: 'test', hash: 'hash' };

describe('MahjongDecisionService 模式路由', () => {
  it('算法模式完全旁路模型 Provider', async () => {
    const provider: ModelProvider = { decide: vi.fn(() => Promise.reject(new Error('不应调用模型'))) };
    const service = new MahjongDecisionService(provider, config, rules);
    const response = await service.decide(makeRequest('algorithm'));

    expect(provider.decide).not.toHaveBeenCalled();
    expect(response).toMatchObject({
      decisionMode: 'algorithm',
      algorithmRuleSet: 'guizhou',
      model: 'guizhou-balanced-v1',
    });
  });

  it('贵州算法的保守策略默认使用 V3', async () => {
    const provider: ModelProvider = { decide: vi.fn(() => Promise.reject(new Error('不应调用模型'))) };
    const service = new MahjongDecisionService(provider, config, rules);
    const response = await service.decide(makeRequest('algorithm', 'conservative'));

    expect(provider.decide).not.toHaveBeenCalled();
    expect(response).toMatchObject({
      decisionMode: 'algorithm',
      algorithmRuleSet: 'guizhou',
      model: 'guizhou-conservative-v3',
      strategyVersion: 'guizhou-conservative-v3',
    });
  });

  it('模型看不到高花猪风险候选，仍返回该候选时改用安全动作', async () => {
    const decide = vi.fn(async (request: ReturnType<typeof makeRequest>) => {
      expect(request.candidates.map(c => c.actionId)).toEqual(['a1']);
      return { actionId: 'a0', confidence: 0.8, reasonCode: 'TEST', rationale: '测试', model: 'test' };
    });
    const base = makeRequest('agent');
    const third: Card = { suit: 'tong', rank: 1 };
    const snapshot = base.snapshot;
    snapshot.gameRules = { mode: 'standard', allowedSuits: ['wan', 'tiao', 'tong'], missingSuit: true };
    snapshot.self.hand = [...snapshot.self.hand, ...snapshot.self.hand, { suit: 'tiao', rank: 1 },
      { suit: 'tiao', rank: 2 }, third];
    snapshot.availableActions.push({ type: 'discard', card: third });
    const request = createAgentDecisionRequest({ ...base, snapshot });
    const service = new MahjongDecisionService({ decide }, config, rules);
    await expect(service.decide(request)).resolves.toMatchObject({ actionId: 'a1', reasonCode: 'MISSING_SUIT_GUARD' });
    expect(decide).toHaveBeenCalledOnce();
  });

  it('Agent 模式继续调用模型 Provider', async () => {
    const provider: ModelProvider = {
      decide: vi.fn(async () => ({
        actionId: 'a0',
        confidence: 0.8,
        reasonCode: 'MODEL_DECISION',
        rationale: '模型选择。',
        model: 'deepseek-test',
      })),
    };
    const service = new MahjongDecisionService(provider, config, rules);
    const response = await service.decide(makeRequest('agent'));

    expect(provider.decide).toHaveBeenCalledOnce();
    expect(response).toMatchObject({
      decisionMode: 'agent',
      algorithmRuleSet: null,
      model: 'deepseek-test',
    });
  });
});

function makeRequest(
  mode: 'agent' | 'algorithm',
  profile: 'conservative' | 'balanced' | 'high_variance' = 'balanced',
) {
  const card: Card = { suit: 'wan', rank: 1 };
  const snapshot: DecisionSnapshot = {
    snapshotVersion: 2,
    decisionId: 7,
    playerId: 0,
    dealer: 0,
    currentPlayer: 0,
    phase: 'discard',
    turnCount: 1,
    wallRemaining: 67,
    self: {
      id: 0,
      hand: [card],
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
    decisionContext: { kind: 'self_turn', drawnCard: card },
    availableActions: [{ type: 'discard', card }],
  };
  return createAgentDecisionRequest({
    requestId: `request-${mode}`,
    sessionId: 'session-test',
    snapshot,
    strategy: {
      profile,
      decisionMode: mode,
      algorithmRuleSet: 'guizhou',
    },
  });
}
