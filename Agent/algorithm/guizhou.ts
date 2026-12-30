import { decideExpert } from '../../Engine/agent/expert';
import type { AgentDecisionRequest, AgentStrategyProfile } from '../../Engine/agent/types';
import { preferMissingSuitActions } from '../../Engine/agent/missingSuit';
import { chooseExchange, exchangeKey } from '../../Engine/agent/exchange';
import { cardEq, isChangJi } from '../../Engine/types/card';
import { projectCandidate } from './metrics';
import { finishDecision, structuralScore, winDecision } from './scoring';
import { decideConservativeV3, GUIZHOU_CONSERVATIVE_V3_VERSION } from './guizhou-v3';
import { decideHighVarianceV2, GUIZHOU_HIGH_VARIANCE_V2_VERSION } from './guizhou-high-variance-v2';
export { GUIZHOU_CONSERVATIVE_V3_VERSION } from './guizhou-v3';
export { GUIZHOU_HIGH_VARIANCE_V2_VERSION } from './guizhou-high-variance-v2';
import type {
  AlgorithmDecision,
  AlgorithmWeightTable,
  ScoredAlgorithmCandidate,
} from './types';

import { decideBalanced } from './guizhou-balanced';
import { GUIZHOU_BALANCED_VERSION } from '../../Engine/agent/types';

export const GUIZHOU_ALGORITHM_VERSION = 'guizhou-logic-v1';
export const GUIZHOU_CONSERVATIVE_V2_VERSION = 'guizhou-conservative-v2';

const WEIGHTS: AlgorithmWeightTable = {
  conservative: { speed: 1.35, waits: 1.45, ukeire: 1.25, value: 0.48, safety: 1.25, calls: 1.45, variance: -0.45 },
  high_variance: { speed: 0.65, waits: 0.48, ukeire: 0.58, value: 1.65, safety: 0.18, calls: 0.42, variance: 1 },
};

const CONSERVATIVE_V2_WEIGHTS: AlgorithmWeightTable = {
  ...WEIGHTS,
  conservative: {
    speed: 1.45,
    waits: 1.55,
    ukeire: 1.35,
    value: 0.3,
    safety: 1.35,
    calls: 0.95,
    variance: -0.3,
  },
};

export function decideGuizhou(request: AgentDecisionRequest): AlgorithmDecision {
  if (request.strategy.profile === 'expert') {
    const result = decideExpert(request.snapshot, request.candidates.map(c => c.action));
    return { ...result, actionId: request.candidates[result.index].actionId };
  }
  if(request.snapshot.phase==='exchange') {
    const result=chooseExchange(request.snapshot,request.strategy.profile,request.candidates.flatMap(c=>c.action.type==='exchange'?[c.action]:[]));
    const candidate=request.candidates.find(c=>c.action.type==='exchange'&&exchangeKey(c.action.cards)===exchangeKey(result.action.cards))!;
    return {actionId:candidate.actionId,confidence:.6,reasonCode:'OPENING_EXCHANGE_EXPECTED_UTILITY',rationale:result.rationale,
      model:request.strategy.profile==='balanced'?GUIZHOU_BALANCED_VERSION:request.strategy.profile==='high_variance'?GUIZHOU_HIGH_VARIANCE_V2_VERSION:GUIZHOU_CONSERVATIVE_V3_VERSION};
  }
  const resolvedProfile = request.strategy.profile;
  const candidates = preferMissingSuitActions(request.snapshot, request.candidates, c => c.action);
  if (candidates.length !== request.candidates.length) request = { ...request, candidates };
  if (resolvedProfile === 'balanced') return decideBalanced(request);
  if (request.strategy.profile === 'conservative'
    && request.strategy.strategyVersion === GUIZHOU_CONSERVATIVE_V3_VERSION) {
    return decideConservativeV3(request);
  }
  if (request.strategy.profile === 'high_variance'
    && (!request.strategy.strategyVersion
      || request.strategy.strategyVersion === GUIZHOU_HIGH_VARIANCE_V2_VERSION)) {
    return decideHighVarianceV2(request);
  }
  const conservativeV2 = isConservativeV2(request);
  const model = conservativeV2
    ? GUIZHOU_CONSERVATIVE_V2_VERSION
    : GUIZHOU_ALGORITHM_VERSION;
  const immediateWin = winDecision(request.snapshot, model, request.strategy.profile);
  if (immediateWin) return immediateWin;
  if (request.candidates.length === 1) {
    return {
      actionId: request.candidates[0].actionId,
      confidence: 0.95,
      reasonCode: 'ONLY_LEGAL_ACTION',
      rationale: '当前只有一个合法候选动作。',
      model,
    };
  }

  const profile = resolvedProfile;
  const scored = request.candidates.map(candidate => (
    scoreCandidate(request, candidate, profile, conservativeV2)
  ));
  return finishDecision(scored, model);
}

function isConservativeV2(request: AgentDecisionRequest): boolean {
  return request.strategy.profile === 'conservative'
    && request.strategy.strategyVersion === GUIZHOU_CONSERVATIVE_V2_VERSION;
}

function scoreCandidate(
  request: AgentDecisionRequest,
  candidate: AgentDecisionRequest['candidates'][number],
  profile: Exclude<AgentStrategyProfile, 'balanced' | 'expert'>,
  conservativeV2: boolean,
): ScoredAlgorithmCandidate {
  const projection = projectCandidate(request.snapshot, candidate);
  const action = candidate.action;
  const weights = conservativeV2 ? CONSERVATIVE_V2_WEIGHTS : WEIGHTS;
  let score = structuralScore(projection, profile, weights, projection.pattern.guizhou);

  if (action.type === 'bao_ting') {
    score += profile === 'conservative'
      ? conservativeV2 ? 980 : 1_050
      : 220;
  }

  const chargesChicken = (action.type === 'discard' || action.type === 'bao_ting')
    && candidate.features.wouldChargeChicken;
  if (chargesChicken) {
    if (profile === 'conservative' && !projection.isTing) {
      score += conservativeV2
        ? conservativeV2ChickenAdjustment(candidate)
        : -2_400;
    }
    if (profile === 'high_variance') score += 780 + candidate.features.earlyChargeChickenValue * 300;
  }

  if (action.type === 'pass') {
    score += profile === 'conservative'
      ? conservativeV2 ? 80 : 210
      : 20;
  }
  if (action.type === 'peng') {
    score += profile === 'conservative'
      ? conservativeV2 ? -40 : -120
      : 310;
    if (isResponsibilityChickenClaim(request, action.discard)) {
      score += projection.isTing
        ? profile === 'conservative'
          ? conservativeV2 ? 240 : 180
          : 650
        : profile === 'conservative'
          ? conservativeV2 ? -120 : -420
          : 420;
    }
  }
  if (action.type === 'ming_gang' || action.type === 'an_gang' || action.type === 'bu_gang') {
    score += profile === 'conservative'
      ? conservativeV2 ? 480 : 260
      : 920;
    if (!request.snapshot.self.hasTongXingZheng) score += conservativeV2 ? 220 : 180;
    score -= candidate.features.opponentPressure * (
      profile === 'conservative' ? conservativeV2 ? 360 : 480 : 220
    );
  }

  return {
    candidate,
    projection,
    score,
    reasonCode: reasonCode(action.type, projection.isTing, chargesChicken),
    rationale: rationale(action.type, projection, profile, chargesChicken),
  };
}

function conservativeV2ChickenAdjustment(
  candidate: AgentDecisionRequest['candidates'][number],
): number {
  const { earlyChargeChickenValue, opponentPressure } = candidate.features;
  return -720
    + earlyChargeChickenValue * 180
    - opponentPressure * 220;
}

function isResponsibilityChickenClaim(
  request: AgentDecisionRequest,
  card: Parameters<typeof isChangJi>[0],
): boolean {
  if (!isChangJi(card)) return false;
  const discarded = Object.values(request.snapshot.discardsByPlayer)
    .flat()
    .filter(candidate => cardEq(candidate, card));
  return discarded.length === 1;
}

function reasonCode(actionType: string, isTing: boolean, chargesChicken: boolean): string {
  if (actionType === 'bao_ting') return 'GUIZHOU_BAO_TING';
  if (chargesChicken) return 'GUIZHOU_CHARGE_CHICKEN';
  if (isTing && actionType === 'discard') return 'GUIZHOU_FAST_WIDE_TING';
  if (actionType === 'pass') return 'GUIZHOU_KEEP_HAND';
  if (actionType === 'peng') return 'GUIZHOU_PENG_VALUE';
  if (actionType.includes('gang')) return 'GUIZHOU_GANG_PASSPORT';
  return 'GUIZHOU_STRUCTURE';
}

function rationale(
  actionType: string,
  projection: ScoredAlgorithmCandidate['projection'],
  profile: AgentStrategyProfile,
  chargesChicken: boolean,
): string {
  const progress = projection.isTing
    ? `进入${projection.waitKinds}种、约${projection.waitRemaining}张的听牌`
    : `保持${projection.shanten}向听和约${projection.ukeireRemaining}张进张`;
  if (actionType === 'bao_ting') return `报听可锁定贵州报听收益；动作后${progress}。`;
  if (chargesChicken) return `${profile}策略评估冲锋鸡收益与责任鸡风险后选择该牌；动作后${progress}。`;
  if (actionType === 'pass') return `过牌保留手牌弹性，避免无收益副露；当前${progress}。`;
  if (actionType === 'peng') return `碰后最佳出牌路径${progress}，已计入副露和责任鸡风险。`;
  if (actionType.includes('gang')) return `杠牌可获得杠分和通行证；杠后结构${progress}，并已扣除抢杠与杠上炮风险。`;
  return `${progress}，并兼顾清一色、大对子、单吊、七对和鸡牌价值。`;
}
