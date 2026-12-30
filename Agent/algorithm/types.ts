import type { AgentActionCandidate, AgentStrategyProfile } from '../../Engine/agent/types';

export interface PatternPotential {
  fullFlush: number;
  sevenPairs: number;
  allPungs: number;
  concealed: number;
  guizhou: number;
}

export interface ActionProjection {
  shanten: number;
  isTing: boolean;
  waitKinds: number;
  waitRemaining: number;
  ukeireKinds: number;
  ukeireRemaining: number;
  pattern: PatternPotential;
  tileRisk: number;
  commitmentCost: number;
  variance: number;
}

export interface ScoredAlgorithmCandidate {
  candidate: AgentActionCandidate;
  projection: ActionProjection;
  score: number;
  reasonCode: string;
  rationale: string;
}

export interface AlgorithmWeights {
  speed: number;
  waits: number;
  ukeire: number;
  value: number;
  safety: number;
  calls: number;
  variance: number;
}

export type AlgorithmWeightTable = Record<Exclude<AgentStrategyProfile, 'balanced' | 'expert'>, AlgorithmWeights>;

export interface AlgorithmDecision {
  actionId: string;
  confidence: number;
  reasonCode: string;
  rationale: string;
  model: string;
}
