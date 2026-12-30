import type { Action } from '../types/action';
import type { DecisionAction, DecisionSnapshot } from '../types/snapshot';
import type { PlayerId } from '../types/game';

export const MAHJONG_AGENT_PROTOCOL_VERSION = 3 as const;
export const GUIZHOU_CONSERVATIVE_V3_VERSION = 'guizhou-conservative-v3' as const;
export const GUIZHOU_HIGH_VARIANCE_V2_VERSION = 'guizhou-high-variance-v2' as const;

export const GUIZHOU_BALANCED_VERSION = 'guizhou-balanced-v1' as const;

export const EXPERT_VERSION = 'guizhou-expert-v1' as const;
export const AGENT_STRATEGY_PROFILES = ['expert', 'balanced', 'conservative', 'high_variance'] as const;
export type AgentStrategyProfile = typeof AGENT_STRATEGY_PROFILES[number];
export const DEFAULT_AGENT_STRATEGY: AgentStrategyProfile = 'expert';
export type MahjongDecisionMode = 'agent' | 'algorithm';
export type MahjongAlgorithmRuleSet = 'guizhou';

export interface AgentStrategyConfig {
  profile: AgentStrategyProfile;
  decisionMode?: MahjongDecisionMode;
  algorithmRuleSet?: MahjongAlgorithmRuleSet;
  strategyVersion?: string;
}

export interface ResolvedAgentStrategyConfig extends AgentStrategyConfig {
  decisionMode: MahjongDecisionMode;
  algorithmRuleSet: MahjongAlgorithmRuleSet;
}

export interface CandidateFeatures {
  winNow: boolean;
  shantenAfter: number | null;
  isTingAfter: boolean | null;
  ukeireKinds: number | null;
  ukeireRemaining: number | null;
  waitKindsAfter: number | null;
  waitRemainingAfter: number | null;
  handValuePotential: number;
  wouldChargeChicken: boolean;
  earlyChargeChickenValue: number;
  tileRisk: number;
  opponentPressure: number;
  commitmentCost: number;
  variance: number;
}

export interface AgentActionCandidate {
  actionId: string;
  action: DecisionAction;
  fingerprint: string;
  features: CandidateFeatures;
}

export type AgentRejectionCode =
  | 'MALFORMED_RESPONSE'
  | 'CORRELATION_MISMATCH'
  | 'ACTION_ID_NOT_FOUND'
  | 'ACTION_TYPE_MISMATCH'
  | 'ACTION_NO_LONGER_CURRENT'
  | 'ENGINE_REJECTED_ACTION';

export interface AgentPreviousRejection {
  actionId?: string;
  code: AgentRejectionCode;
  message: string;
  legalActionIds: string[];
}

export interface AgentDecisionRequest {
  protocolVersion: typeof MAHJONG_AGENT_PROTOCOL_VERSION;
  requestId: string;
  sessionId: string;
  decisionId: number;
  playerId: PlayerId;
  strategy: AgentStrategyConfig;
  snapshot: DecisionSnapshot;
  candidates: AgentActionCandidate[];
  attempt: number;
  previousRejection: AgentPreviousRejection | null;
}

export interface AgentDecisionResponse {
  protocolVersion: typeof MAHJONG_AGENT_PROTOCOL_VERSION;
  requestId: string;
  sessionId: string;
  decisionId: number;
  playerId: PlayerId;
  actionId: string;
  confidence: number;
  reasonCode: string;
  rationale: string;
  model: string;
  decisionMode: MahjongDecisionMode;
  algorithmRuleSet: MahjongAlgorithmRuleSet | null;
  latencyMs: number;
  ruleVersion?: string;
  strategyVersion?: string;
}

export interface ResolvedAgentDecision {
  requestId: string;
  actionId: string;
  action: Action;
  response: AgentDecisionResponse | null;
  source: 'model' | 'algorithm' | 'fallback';
  attempts: number;
  fallbackReason?: string;
}

export type AgentDecisionTriggerMode = 'ai_player' | 'trusteeship' | 'hint';
export type AgentDecisionSource = 'model' | 'algorithm' | 'fallback';
export type AgentDecisionExecutionStatus =
  | 'applied'
  | 'suggested'
  | 'overridden'
  | 'rejected'
  | 'stale'
  | 'cancelled';
export type AgentDecisionActor = 'agent' | 'human' | 'engine';

export interface AgentDecisionRecord {
  format: 'rzmajiang-agent-decision';
  schemaVersion: 1;
  recordedAt: string;
  updatedAt: string;
  sessionId: string;
  decisionId: number;
  playerId: PlayerId;
  phase: DecisionSnapshot['phase'];
  snapshot: {
    file: string;
    snapshotVersion: DecisionSnapshot['snapshotVersion'];
  };
  trigger: {
    mode: AgentDecisionTriggerMode;
  };
  strategy: AgentStrategyConfig;
  recommendation: {
    requestId: string;
    actionId: string;
    action: Action;
    source: AgentDecisionSource;
    reasonCode: string;
    rationale: string;
    confidence: number | null;
    model: string | null;
    latencyMs: number | null;
    attempts: number;
    fallbackReason: string | null;
    ruleVersion: string | null;
    strategyVersion: string | null;
  };
  execution: {
    status: AgentDecisionExecutionStatus;
    actor: AgentDecisionActor;
    finalAction: Action | null;
    legalValidation: 'passed' | 'failed' | 'not_run';
    rejectionReason: string | null;
    appliedAt: string | null;
  };
}
