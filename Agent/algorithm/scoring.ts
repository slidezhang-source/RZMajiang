import { winChoice } from '../../Engine/agent/winValue';
import type { AgentStrategyProfile } from '../../Engine/agent/types';
import type { DecisionSnapshot } from '../../Engine/types/snapshot';
import type { ActionProjection } from './types';
import type {
  AlgorithmDecision,
  AlgorithmWeightTable,
  ScoredAlgorithmCandidate,
} from './types';

export function structuralScore(
  projection: ActionProjection,
  profile: Exclude<AgentStrategyProfile, 'balanced' | 'expert'>,
  weights: AlgorithmWeightTable,
  value: number,
): number {
  const profileWeights = weights[profile];
  const progress = Math.max(0, 6 - projection.shanten);
  const waiting = projection.isTing ? 1 : 0;
  return progress * 900 * profileWeights.speed
    + waiting * 1_800 * profileWeights.speed
    + projection.waitKinds * 110 * profileWeights.waits
    + projection.waitRemaining * 45 * profileWeights.waits
    + projection.ukeireKinds * 35 * profileWeights.ukeire
    + projection.ukeireRemaining * 14 * profileWeights.ukeire
    + value * 800 * profileWeights.value
    + (1 - projection.tileRisk) * 260 * profileWeights.safety
    - projection.commitmentCost * 260 * profileWeights.calls
    + projection.variance * 220 * profileWeights.variance;
}

export function finishDecision(
  scored: ScoredAlgorithmCandidate[],
  model: string,
): AlgorithmDecision {
  if (scored.length === 0) throw new Error('逻辑算法没有可评估的候选动作');
  const sorted = [...scored].sort((left, right) => {
    const difference = right.score - left.score;
    if (Math.abs(difference) > Number.EPSILON) return difference;
    return left.candidate.actionId.localeCompare(right.candidate.actionId);
  });
  const best = sorted[0];
  const second = sorted[1];
  const gap = second ? Math.max(0, best.score - second.score) : 500;
  const confidence = best.candidate.action.type === 'hu'
    ? 0.99
    : Math.min(0.95, 0.56 + gap / 1800);
  return {
    actionId: best.candidate.actionId,
    confidence,
    reasonCode: best.reasonCode,
    rationale: best.rationale,
    model,
  };
}

export function winDecision(snapshot: DecisionSnapshot, model: string, profile: AgentStrategyProfile): AlgorithmDecision | null {
  const action = winChoice(snapshot, profile);
  if (!action) return null;
  const value = snapshot.winEstimate;
  return {
    actionId: `a${snapshot.availableActions.indexOf(action)}`, confidence: snapshot.availableActions.length === 1 ? 1 : 0.8,
    reasonCode: action.type === 'hu' ? 'WIN_AVAILABLE' : 'PLAY_FOR_DRAW',
    rationale: value ? `胡牌净收益约 ${value.winNet.toFixed(1)} 分，继续对局约 ${value.continuationNet.toFixed(1)} 分，按当前风格选择${action.type === 'hu' ? '胡牌' : '保听'}。` : '按现有合法动作选择胡牌。',
    model,
  };
}
