import { AGENT_STRATEGY_PROFILES } from '../Engine/agent/types';
import {
  actionFingerprint,
  createAgentCandidates,
  isAgentDecisionResponse,
  resolveAgentStrategyConfig,
} from '../Engine/agent/protocol';
import {
  MAHJONG_AGENT_PROTOCOL_VERSION,
  type AgentDecisionRequest,
  type AgentDecisionResponse,
  type AgentStrategyProfile,
} from '../Engine/agent/types';
import type { AgentServiceConfig } from './config';
import type { ModelProvider } from './provider';
import { type RulesMemory, STRATEGY_VERSION } from './prompt';
import { preferMissingSuitActions } from '../Engine/agent/missingSuit';
import { chooseFallbackCandidate } from '../Engine/agent/fallback';
import { algorithmRuleVersion, MahjongLogicDecisionEngine } from './algorithm';

const STRATEGIES = new Set<AgentStrategyProfile>(AGENT_STRATEGY_PROFILES);

export function assertDecisionRequest(value: unknown): asserts value is AgentDecisionRequest {
  if (!value || typeof value !== 'object') throw new Error('请求体必须是对象');
  const request = value as Partial<AgentDecisionRequest>;
  if (request.protocolVersion !== MAHJONG_AGENT_PROTOCOL_VERSION) throw new Error('不支持的协议版本');
  if (typeof request.requestId !== 'string' || request.requestId.length < 1) throw new Error('requestId 不合法');
  if (typeof request.sessionId !== 'string' || request.sessionId.length < 1) throw new Error('sessionId 不合法');
  if (!Number.isInteger(request.decisionId) || !Number.isInteger(request.playerId)) throw new Error('决策关联字段不合法');
  if (!request.strategy || !STRATEGIES.has(request.strategy.profile)) throw new Error('策略配置不合法');
  if (request.strategy.decisionMode && !['agent', 'algorithm'].includes(request.strategy.decisionMode)) {
    throw new Error('决策模式不合法');
  }
  if (request.strategy.algorithmRuleSet && request.strategy.algorithmRuleSet !== 'guizhou') {
    throw new Error('算法规则集不合法');
  }
  if (!request.snapshot || request.snapshot.decisionId !== request.decisionId || request.snapshot.playerId !== request.playerId) {
    throw new Error('快照与决策关联字段不一致');
  }
  if (!Array.isArray(request.candidates) || request.candidates.length === 0) throw new Error('候选动作不能为空');
  const expected = createAgentCandidates(request.snapshot);
  if (expected.length !== request.candidates.length) throw new Error('候选动作与快照不一致');
  for (let index = 0; index < expected.length; index += 1) {
    const actual = request.candidates[index];
    if (!actual || actual.actionId !== expected[index].actionId) throw new Error('候选 actionId 不合法');
    if (actual.fingerprint !== actionFingerprint(actual.action) || actual.fingerprint !== expected[index].fingerprint) {
      throw new Error('候选动作指纹不一致');
    }
    if (JSON.stringify(actual.features) !== JSON.stringify(expected[index].features)) {
      throw new Error('候选动作特征与服务端计算结果不一致');
    }
  }
  if (typeof request.attempt !== 'number' || !Number.isInteger(request.attempt) || request.attempt < 1 || request.attempt > 3) throw new Error('attempt 不合法');
}

export class MahjongDecisionService {
  private readonly cache = new Map<string, AgentDecisionResponse>();
  private readonly algorithm = new MahjongLogicDecisionEngine();

  constructor(
    private readonly provider: ModelProvider,
    private readonly config: AgentServiceConfig,
    private readonly rules: RulesMemory,
  ) {}

  async decide(value: unknown): Promise<AgentDecisionResponse> {
    assertDecisionRequest(value);
    const request = value;
    const cacheKey = `${request.requestId}:${request.attempt}`;
    const cached = this.cache.get(cacheKey);
    if (cached) return cached;

    const started = Date.now();
    const strategy = resolveAgentStrategyConfig(request.snapshot.phase === 'exchange' ? {...request.strategy,decisionMode:'algorithm'} : request.strategy);
    const candidates = preferMissingSuitActions(request.snapshot, request.candidates, c => c.action);
    const providerRequest = candidates.length === request.candidates.length ? request : { ...request, candidates };
    let result = strategy.decisionMode === 'algorithm'
      ? this.algorithm.decide(request)
      : await this.provider.decide(providerRequest, new AbortController().signal);
    if (request.candidates.some(c => c.actionId === result.actionId)
      && !candidates.some(c => c.actionId === result.actionId)) {
      const fallback = chooseFallbackCandidate(request.snapshot, strategy.profile, candidates);
      result = { actionId: fallback.actionId, confidence: 0.8, model: 'deterministic-fallback',
        reasonCode: 'MISSING_SUIT_GUARD', rationale: '优先打掉第三门，避免花猪或将第三门锁进碰杠区。' };
    }
    const response: AgentDecisionResponse = {
      protocolVersion: MAHJONG_AGENT_PROTOCOL_VERSION,
      requestId: request.requestId,
      sessionId: request.sessionId,
      decisionId: request.decisionId,
      playerId: request.playerId,
      actionId: result.actionId,
      confidence: result.confidence,
      reasonCode: result.reasonCode,
      rationale: result.rationale,
      model: result.model,
      decisionMode: strategy.decisionMode,
      algorithmRuleSet: strategy.decisionMode === 'algorithm' ? strategy.algorithmRuleSet : null,
      latencyMs: Date.now() - started,
      ruleVersion: strategy.decisionMode === 'algorithm'
        ? algorithmRuleVersion(strategy.algorithmRuleSet)
        : `${this.rules.version}:${this.rules.hash.slice(0, 12)}`,
      strategyVersion: strategy.strategyVersion || STRATEGY_VERSION,
    };
    if (!isAgentDecisionResponse(response)) throw new Error('服务生成了无效响应');
    this.cache.set(cacheKey, response);
    if (this.cache.size > 2000) this.cache.delete(this.cache.keys().next().value!);
    return response;
  }
}
