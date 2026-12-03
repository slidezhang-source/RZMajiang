import type { Action, ActionExecutionResult } from '@engine/types/action';
import type { DecisionSnapshot } from '@engine/types/snapshot';
import type {
  AgentDecisionActor,
  AgentDecisionExecutionStatus,
  AgentDecisionRecord,
  AgentDecisionTriggerMode,
  AgentStrategyConfig,
  ResolvedAgentDecision,
} from '@engine/agent/types';
import { snapshotFileName } from '../utils/snapshotYaml';

const MAX_REASON_LENGTH = 500;
const MAX_REASON_CODE_LENGTH = 64;
const MAX_RATIONALE_LENGTH = 300;

export function createAgentDecisionRecord(input: {
  sessionId: string;
  snapshot: DecisionSnapshot;
  strategy: AgentStrategyConfig;
  triggerMode: AgentDecisionTriggerMode;
  result: ResolvedAgentDecision;
  action: Action;
  status: AgentDecisionExecutionStatus;
  actor: AgentDecisionActor;
  executionResult?: ActionExecutionResult;
  fallbackReason?: string;
  now?: Date;
}): AgentDecisionRecord {
  const now = (input.now ?? new Date()).toISOString();
  const response = input.result.response;
  const rawFallbackReason = input.fallbackReason ?? input.result.fallbackReason ?? null;
  const fallbackReason = rawFallbackReason ? sanitizeFallbackReason(rawFallbackReason) : null;
  const accepted = input.executionResult?.accepted;

  return {
    format: 'rzmajiang-agent-decision',
    schemaVersion: 1,
    recordedAt: now,
    updatedAt: now,
    sessionId: input.sessionId,
    decisionId: input.snapshot.decisionId,
    playerId: input.snapshot.playerId,
    phase: input.snapshot.phase,
    snapshot: {
      file: snapshotFileName(input.snapshot),
      snapshotVersion: input.snapshot.snapshotVersion,
    },
    trigger: { mode: input.triggerMode },
    strategy: input.strategy,
    recommendation: {
      requestId: input.result.requestId,
      actionId: input.result.actionId,
      action: input.action,
      source: input.result.source,
      reasonCode: truncate(response?.reasonCode ?? 'LOCAL_FALLBACK', MAX_REASON_CODE_LENGTH),
      rationale: truncate(
        response?.rationale
          ?? fallbackReason
          ?? `使用${input.strategy.profile}本地策略选择动作。`,
        MAX_RATIONALE_LENGTH,
      ),
      confidence: response?.confidence ?? null,
      model: response?.model ?? null,
      latencyMs: response?.latencyMs ?? null,
      attempts: input.result.attempts,
      fallbackReason: fallbackReason ? truncate(fallbackReason, MAX_REASON_LENGTH) : null,
      ruleVersion: response?.ruleVersion ?? null,
      strategyVersion: response?.strategyVersion ?? input.strategy.strategyVersion ?? null,
    },
    execution: {
      status: accepted === false ? 'rejected' : input.status,
      actor: input.actor,
      finalAction: input.status === 'suggested' || accepted === false ? null : input.action,
      legalValidation: input.status === 'suggested'
        ? 'passed'
        : accepted === false ? 'failed' : 'passed',
      rejectionReason: accepted === false
        ? input.executionResult?.reason ?? 'engine_rejected_action'
        : null,
      appliedAt: accepted === true ? now : null,
    },
  };
}

export function finalizeHintDecisionRecord(input: {
  record: AgentDecisionRecord;
  finalAction: Action;
  sameAsRecommendation: boolean;
  executionResult: ActionExecutionResult;
  now?: Date;
}): AgentDecisionRecord {
  const now = (input.now ?? new Date()).toISOString();
  const accepted = input.executionResult.accepted;
  return {
    ...input.record,
    updatedAt: now,
    execution: {
      status: accepted
        ? input.sameAsRecommendation ? 'applied' : 'overridden'
        : 'rejected',
      actor: 'human',
      finalAction: accepted ? input.finalAction : null,
      legalValidation: accepted ? 'passed' : 'failed',
      rejectionReason: accepted ? null : input.executionResult.reason ?? 'engine_rejected_action',
      appliedAt: accepted ? now : null,
    },
  };
}

function truncate(value: string, maxLength: number): string {
  return value.length <= maxLength ? value : value.slice(0, maxLength);
}

function sanitizeFallbackReason(value: string): string {
  const providerFailure = value.match(/DeepSeek 请求失败 HTTP \d+/);
  if (providerFailure) return providerFailure[0];
  return truncate(
    value
      .replace(/sk-[A-Za-z0-9_-]+/g, '[REDACTED]')
      .replace(/(x-api-key|authorization)\s*[:=]\s*\S+/gi, '$1: [REDACTED]'),
    MAX_REASON_LENGTH,
  );
}
