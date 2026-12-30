import { decideExpert } from '@engine/agent/expert';
import { algorithmRuleVersion, decideGuizhou } from '../../../Agent/algorithm';
import {
  createAgentDecisionRequest,
  resolveAgentStrategyConfig,
} from '@engine/agent/protocol';
import {
  MAHJONG_AGENT_PROTOCOL_VERSION,
  type AgentStrategyConfig,
  type ResolvedAgentDecision,
} from '@engine/agent/types';
import type { DecisionSnapshot } from '@engine/types/snapshot';
import { createClientId } from '../utils/createClientId';

/**
 * 在 H5 内直接执行逻辑算法，避免本地决策服务不可用时悄悄退回另一套兜底策略。
 */
export function decideWithLocalAlgorithm(
  snapshot: DecisionSnapshot,
  strategyInput: AgentStrategyConfig,
  sessionId: string,
): ResolvedAgentDecision {
  const strategy = resolveAgentStrategyConfig(strategyInput);
  if (strategy.decisionMode !== 'algorithm') {
    throw new Error('本地逻辑决策仅支持 algorithm 模式');
  }

  const requestId = createClientId();
  const startedAt = Date.now();
  const { result, selected } = selectAction(snapshot, strategy, requestId, sessionId);

  const response = {
    protocolVersion: MAHJONG_AGENT_PROTOCOL_VERSION,
    requestId,
    sessionId,
    decisionId: snapshot.decisionId,
    playerId: snapshot.playerId,
    actionId: selected.actionId,
    confidence: result.confidence,
    reasonCode: result.reasonCode,
    rationale: result.rationale,
    model: result.model,
    decisionMode: 'algorithm' as const,
    algorithmRuleSet: strategy.algorithmRuleSet,
    latencyMs: Date.now() - startedAt,
    ruleVersion: algorithmRuleVersion(strategy.algorithmRuleSet),
    strategyVersion: strategy.strategyVersion ?? result.model,
  };

  return {
    requestId,
    actionId: selected.actionId,
    action: selected.action,
    response,
    source: 'algorithm',
    attempts: 1,
  };
}

function selectAction(snapshot: DecisionSnapshot, strategy: AgentStrategyConfig, requestId: string, sessionId: string) {
  if (strategy.profile === 'expert') {
    const result = decideExpert(snapshot);
    return { result, selected: { actionId: `a${result.index}`, action: result.action } };
  }
  const request = createAgentDecisionRequest({
    requestId,
    sessionId,
    snapshot,
    strategy,
  });
  const result = decideGuizhou(request);
  const selected = request.candidates.find(candidate => candidate.actionId === result.actionId);
  if (!selected) throw new Error('本地逻辑算法返回了候选集合之外的动作');
  return { result, selected };
}
