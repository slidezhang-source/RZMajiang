import { decideExpert } from './expert';
import { winChoice } from './winValue';
import type { DecisionSnapshot } from '../types/snapshot';
import { chooseExchange, exchangeKey } from './exchange';
import type { AgentActionCandidate, AgentStrategyProfile } from './types';
import { preferMissingSuitActions } from './missingSuit';
import { createAgentCandidates } from './protocol';

type LegacyProfile = Exclude<AgentStrategyProfile, 'expert'>;
const WEIGHTS: Record<LegacyProfile, {
  progress: number;
  waitWidth: number;
  value: number;
  chicken: number;
  safety: number;
  flexibility: number;
  variance: number;
}> = {
  conservative: { progress: 0.45, waitWidth: 0.30, value: 0.10, chicken: 0, safety: 0.10, flexibility: 0.15, variance: -0.10 },
  balanced: { progress: 0.40, waitWidth: 0.25, value: 0.18, chicken: 0.04, safety: 0.12, flexibility: 0.12, variance: 0 },
  high_variance: { progress: 0.15, waitWidth: 0.05, value: 0.40, chicken: 0.30, safety: 0, flexibility: 0.05, variance: 0.30 },
};

const BAO_TING_BONUS: Record<LegacyProfile, number> = {
  conservative: 0.25,
  balanced: 0.2,
  high_variance: -0.08,
};

function score(candidate: AgentActionCandidate, profile: LegacyProfile): number {
  const features = candidate.features;
  const weights = WEIGHTS[profile];
  const shanten = features.shantenAfter ?? 6;
  const progress = Math.max(0, Math.min(1, 1 - shanten / 6));
  const waitWidth = Math.min(1, (features.waitRemainingAfter ?? 0) / 12);
  const flexibility = Math.min(1, (features.ukeireRemaining ?? 0) / 24);
  const safety = 1 - features.tileRisk;
  return weights.progress * progress
    + weights.waitWidth * waitWidth
    + weights.value * features.handValuePotential
    + weights.chicken * features.earlyChargeChickenValue
    + weights.safety * safety
    + weights.flexibility * flexibility
    + weights.variance * features.variance
    + (candidate.action.type === 'bao_ting' ? BAO_TING_BONUS[profile] : 0);
}

/** 联机机器人只需动作，专家可直接搜索，省去旧算法候选特征的计算。 */
export function chooseFallbackAction(snapshot: DecisionSnapshot, profile: AgentStrategyProfile) {
  return profile === 'expert' ? decideExpert(snapshot).action : chooseFallbackCandidate(snapshot, profile).action;
}

export function chooseFallbackCandidate(
  snapshot: DecisionSnapshot,
  profile: AgentStrategyProfile,
  candidates = createAgentCandidates(snapshot),
): AgentActionCandidate {
  if (profile === 'expert') {
    return candidates[decideExpert(snapshot, candidates.map(c => c.action)).index];
  }
  if (snapshot.phase === 'exchange') {
    const chosen=chooseExchange(snapshot,profile,candidates.flatMap(c=>c.action.type==='exchange'?[c.action]:[])).action;
    return candidates.find(c=>c.action.type==='exchange'&&exchangeKey(c.action.cards)===exchangeKey(chosen.cards))!;
  }
  candidates = preferMissingSuitActions(snapshot, candidates, candidate => candidate.action);
  if (candidates.length === 0) {
    throw new Error('决策快照没有合法候选动作');
  }

  const decision = winChoice(snapshot, profile);
  if (decision) {
    const actionId = `a${snapshot.availableActions.indexOf(decision)}`;
    const choice = candidates.find(candidate => candidate.actionId === actionId);
    if (choice) return choice;
  }
  if (candidates.length === 1) return candidates[0];

  if (snapshot.phase === 'response') {
    const pass = candidates.find(candidate => candidate.action.type === 'pass');
    if (profile === 'conservative') return pass ?? candidates[0];

    const gang = candidates.find(candidate => candidate.action.type === 'ming_gang');
    if (gang) return gang;

    const peng = candidates.find(candidate => candidate.action.type === 'peng');
    if (peng) return peng;

    return pass ?? candidates[0];
  }

  const plays = candidates.filter(candidate => (
    candidate.action.type === 'discard' || candidate.action.type === 'bao_ting'
  ));
  if (plays.length === 0) return candidates[0];

  let eligible = plays;
  if (profile === 'conservative') {
    const avoidsPrematureChicken = plays.filter(candidate => (
      !candidate.features.wouldChargeChicken || candidate.features.isTingAfter === true
    ));
    if (avoidsPrematureChicken.length > 0) eligible = avoidsPrematureChicken;
  }

  return [...eligible].sort((left, right) => {
    const scoreDifference = score(right, profile) - score(left, profile);
    if (Math.abs(scoreDifference) > Number.EPSILON) return scoreDifference;
    return left.fingerprint.localeCompare(right.fingerprint);
  })[0];
}
