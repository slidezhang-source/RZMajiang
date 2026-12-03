import {
  GUIZHOU_HIGH_VARIANCE_V2_VERSION,
  type AgentDecisionRequest,
} from '../../Engine/agent/types';
import { projectCandidate } from './metrics';
import { finishDecision, structuralScore, winDecision } from './scoring';
import type {
  AlgorithmDecision,
  AlgorithmWeightTable,
  PatternPotential,
  ScoredAlgorithmCandidate,
} from './types';

export { GUIZHOU_HIGH_VARIANCE_V2_VERSION } from '../../Engine/agent/types';

const WEIGHTS: AlgorithmWeightTable = {
  conservative: { speed: 1, waits: 1, ukeire: 1, value: 1, safety: 1, calls: 1, variance: 0 },
  high_variance: {
    speed: 0.72,
    waits: 0.72,
    ukeire: 0.66,
    value: 0,
    safety: 0.08,
    calls: 0.32,
    variance: 0.8,
  },
};

/**
 * 赌狗 V2：先选择最有希望的大牌路线，而不是把几个牌型潜力简单求和。
 * 这样会明确保留清一色、七对或大对子骨架，并避免为了普通速度过早拆牌。
 */
export function decideHighVarianceV2(request: AgentDecisionRequest): AlgorithmDecision {
  const immediateWin = winDecision(request.snapshot, GUIZHOU_HIGH_VARIANCE_V2_VERSION, request.strategy.profile);
  if (immediateWin) return immediateWin;
  if (request.candidates.length === 1) {
    return {
      actionId: request.candidates[0].actionId,
      confidence: 0.95,
      reasonCode: 'ONLY_LEGAL_ACTION',
      rationale: '当前只有一个合法候选动作。',
      model: GUIZHOU_HIGH_VARIANCE_V2_VERSION,
    };
  }

  const scored = request.candidates.map(candidate => {
    const projection = projectCandidate(request.snapshot, candidate);
    const action = candidate.action;
    const route = bigHandRoute(projection.pattern);
    const stageMultiplier = request.snapshot.wallRemaining > 44
      ? 1.28
      : request.snapshot.wallRemaining > 24 ? 1.12 : 1;
    let score = structuralScore(projection, 'high_variance', WEIGHTS, 0)
      + route.score * stageMultiplier;

    // 报听胡本身就是大牌。合法报听时优先锁定，不再被普通宽听抢走。
    if (action.type === 'bao_ting') score += 5_200;

    const chargesChicken = (action.type === 'discard' || action.type === 'bao_ting')
      && candidate.features.wouldChargeChicken;
    if (chargesChicken) {
      score += 260 + candidate.features.earlyChargeChickenValue * 180;
    }

    if (action.type === 'pass') score += 120;
    if (action.type === 'peng') {
      // 只有碰后仍保有大对子/清一色路线时，牌型分才足以抵消副露代价。
      score -= 120;
      if (route.name === 'all_pungs' || route.name === 'full_flush') score += 360;
    }
    if (action.type === 'ming_gang' || action.type === 'an_gang' || action.type === 'bu_gang') {
      score += 420;
      if (route.name === 'all_pungs' || route.name === 'full_flush') score += 420;
      score -= candidate.features.opponentPressure * 180;
    }

    return {
      candidate,
      projection,
      score,
      reasonCode: reasonCode(action.type, route.name, projection.isTing, chargesChicken),
      rationale: rationale(action.type, route.label, projection, chargesChicken),
    } satisfies ScoredAlgorithmCandidate;
  });

  return finishDecision(scored, GUIZHOU_HIGH_VARIANCE_V2_VERSION);
}

type BigHandRouteName = 'full_flush' | 'seven_pairs' | 'all_pungs';

function bigHandRoute(pattern: PatternPotential): {
  name: BigHandRouteName;
  label: string;
  score: number;
} {
  const routes = [
    {
      name: 'full_flush' as const,
      label: '清一色',
      // 三门平均分布不应被误判为清一色路线；超过 40% 后快速提高投入。
      score: Math.pow(Math.max(0, (pattern.fullFlush - 0.4) / 0.6), 1.55) * 10_500,
    },
    {
      name: 'seven_pairs' as const,
      label: '七对',
      score: Math.pow(pattern.sevenPairs, 1.7) * pattern.concealed * 10_500,
    },
    {
      name: 'all_pungs' as const,
      label: '大对子',
      score: Math.pow(pattern.allPungs, 1.7) * 9_000,
    },
  ];
  routes.sort((left, right) => right.score - left.score);
  const [best, second] = routes;
  return { ...best, score: best.score + second.score * 0.12 };
}

function reasonCode(
  actionType: string,
  route: BigHandRouteName,
  isTing: boolean,
  chargesChicken: boolean,
): string {
  if (actionType === 'bao_ting') return 'GUIZHOU_V2_BIG_HAND_BAO_TING';
  if (isTing) return 'GUIZHOU_V2_BIG_HAND_TING';
  if (chargesChicken) return 'GUIZHOU_V2_CHARGE_CHICKEN';
  if (actionType === 'pass') return 'GUIZHOU_V2_KEEP_BIG_HAND_ROUTE';
  if (actionType === 'peng' || actionType.includes('gang')) return 'GUIZHOU_V2_BIG_HAND_CALL';
  return `GUIZHOU_V2_${route.toUpperCase()}`;
}

function rationale(
  actionType: string,
  routeLabel: string,
  projection: ScoredAlgorithmCandidate['projection'],
  chargesChicken: boolean,
): string {
  const progress = projection.isTing
    ? `已进入${projection.waitKinds}种、约${projection.waitRemaining}张听牌`
    : `当前${projection.shanten}向听、约${projection.ukeireRemaining}张进张`;
  if (actionType === 'bao_ting') return `报听胡属于大牌，优先锁定；${progress}。`;
  if (chargesChicken) return `在保留${routeLabel}路线的同时尝试冲锋鸡；${progress}。`;
  if (actionType === 'pass') return `过牌避免破坏${routeLabel}骨架；${progress}。`;
  if (actionType === 'peng' || actionType.includes('gang')) {
    return `副露后仍以${routeLabel}为主要大牌路线；${progress}。`;
  }
  return `优先保留${routeLabel}骨架；${progress}。`;
}
