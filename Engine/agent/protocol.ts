import type { DecisionSnapshot } from '../types/snapshot';
import { exchangeCandidates } from './exchange';
import {
  EXPERT_VERSION,
  GUIZHOU_BALANCED_VERSION,
  GUIZHOU_CONSERVATIVE_V3_VERSION,
  GUIZHOU_HIGH_VARIANCE_V2_VERSION,
  MAHJONG_AGENT_PROTOCOL_VERSION,
  type AgentActionCandidate,
  type AgentDecisionRequest,
  type AgentDecisionResponse,
  type AgentStrategyConfig,
  type ResolvedAgentStrategyConfig,
} from './types';
import { createCandidateFeatureContext, extractCandidateFeatures } from './features';

function stableValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stableValue);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, nested]) => [key, stableValue(nested)]),
    );
  }
  return value;
}

export function actionFingerprint(action: unknown): string {
  return JSON.stringify(stableValue(action));
}

export function createAgentCandidates(snapshot: DecisionSnapshot): AgentActionCandidate[] {
  const featureContext = createCandidateFeatureContext(snapshot);
  return (snapshot.phase === 'exchange' ? exchangeCandidates(snapshot) : snapshot.availableActions).map((action, index) => ({
    actionId: `a${index}`,
    action,
    fingerprint: actionFingerprint(action),
    features: extractCandidateFeatures(snapshot, action, featureContext),
  }));
}

export function createAgentDecisionRequest(input: {
  requestId: string;
  sessionId: string;
  snapshot: DecisionSnapshot;
  strategy: AgentStrategyConfig;
  attempt?: number;
  previousRejection?: AgentDecisionRequest['previousRejection'];
}): AgentDecisionRequest {
  return {
    protocolVersion: MAHJONG_AGENT_PROTOCOL_VERSION,
    requestId: input.requestId,
    sessionId: input.sessionId,
    decisionId: input.snapshot.decisionId,
    playerId: input.snapshot.playerId,
    strategy: input.strategy,
    snapshot: input.snapshot,
    candidates: createAgentCandidates(input.snapshot),
    attempt: input.attempt ?? 1,
    previousRejection: input.previousRejection ?? null,
  };
}

export function resolveAgentStrategyConfig(
  strategy: AgentStrategyConfig,
): ResolvedAgentStrategyConfig {
  if (strategy.profile === 'expert') {
    return { profile: 'expert', decisionMode: 'algorithm', algorithmRuleSet: 'guizhou', strategyVersion: EXPERT_VERSION };
  }
  const resolved: ResolvedAgentStrategyConfig = {
    ...strategy,
    decisionMode: strategy.decisionMode ?? 'agent',
    algorithmRuleSet: strategy.algorithmRuleSet ?? 'guizhou',
  };
  if (resolved.decisionMode === 'algorithm'
    && resolved.algorithmRuleSet === 'guizhou'
    && resolved.profile === 'conservative'
    && !resolved.strategyVersion) {
    resolved.strategyVersion = GUIZHOU_CONSERVATIVE_V3_VERSION;
  }
  if (resolved.decisionMode === 'algorithm'
    && resolved.algorithmRuleSet === 'guizhou'
    && resolved.profile === 'high_variance'
    && !resolved.strategyVersion) {
    resolved.strategyVersion = GUIZHOU_HIGH_VARIANCE_V2_VERSION;
  }
  if (resolved.decisionMode === 'algorithm' && resolved.profile === 'balanced' && !resolved.strategyVersion) {
    resolved.strategyVersion = GUIZHOU_BALANCED_VERSION;
  }
  return resolved;
}

export function isAgentDecisionResponse(value: unknown): value is AgentDecisionResponse {
  if (!value || typeof value !== 'object') return false;
  const response = value as Partial<AgentDecisionResponse>;
  return response.protocolVersion === MAHJONG_AGENT_PROTOCOL_VERSION
    && typeof response.requestId === 'string'
    && typeof response.sessionId === 'string'
    && Number.isInteger(response.decisionId)
    && Number.isInteger(response.playerId)
    && typeof response.actionId === 'string'
    && typeof response.confidence === 'number'
    && response.confidence >= 0
    && response.confidence <= 1
    && typeof response.reasonCode === 'string'
    && typeof response.rationale === 'string'
    && typeof response.model === 'string'
    && (response.decisionMode === 'agent' || response.decisionMode === 'algorithm')
    && (
      response.algorithmRuleSet === null
      || response.algorithmRuleSet === 'guizhou'
    )
    && typeof response.latencyMs === 'number';
}
