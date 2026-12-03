import { GUIZHOU_BALANCED_VERSION, type AgentDecisionRequest } from '../../Engine/agent/types';
import type { DecisionSnapshot } from '../../Engine/types/snapshot';
import { calculateShanten } from '../../Engine/agent/features';
import { patternPotential, projectCandidate } from './metrics';
import { conservativeTileDanger } from './guizhou-v3';
import { finishDecision, winDecision } from './scoring';
import type { PatternPotential } from './types';

function routeStrength(pattern: PatternPotential): number {
  return Math.max(0, (pattern.fullFlush - 0.45) / 0.55, pattern.sevenPairs, pattern.allPungs);
}

export function balancedAttack(snapshot: DecisionSnapshot): number {
  const { self } = snapshot;
  const melds = self.pengArea.length / 3 + self.gangArea.length;
  const distance = calculateShanten(self.hand, melds);
  const readiness = Math.max(0, Math.min(1, (4 - distance) / 3));
  const strength = routeStrength(patternPotential(self));
  const suits = snapshot.gameRules?.allowedSuits.length ?? 3;
  const initialWall = suits * 36 - (1 + snapshot.opponents.length) * 13 - 1;
  const timeLeft = Math.min(1, snapshot.wallRemaining / initialWall);
  const pressure = snapshot.opponents.some(player => player.isBaoTing) ? 0.45 : 1;
  return timeLeft * pressure * (0.4 * readiness + 0.6 * strength * strength);
}

export function decideBalanced(request: AgentDecisionRequest) {
  const { snapshot } = request;
  const win = winDecision(snapshot, GUIZHOU_BALANCED_VERSION, request.strategy.profile);
  if (win) return win;
  const attack = balancedAttack(snapshot);
  const scored = request.candidates.map(candidate => {
    const projection = projectCandidate(snapshot, candidate);
    const action = candidate.action;
    const risk = action.type === 'discard' || action.type === 'bao_ting' || action.type === 'bu_gang'
      ? conservativeTileDanger(snapshot, action.card) : projection.tileRisk;
    const route = routeStrength(projection.pattern);
    const progress = -projection.shanten * (3500 - 1500 * attack)
      + (projection.isTing ? 4000 + projection.waitRemaining * 95 + projection.waitKinds * 35
        : Math.min(1300, projection.ukeireRemaining * 20 + projection.ukeireKinds * 12));
    let score = progress + attack * route * route * 6500 - risk * (3400 - 1800 * attack);
    if (action.type === 'bao_ting') score += 800;
    if (action.type.includes('gang')) score += 300 + 300 * attack;
    if (candidate.features.wouldChargeChicken) score += 450 * attack - 180;
    return { candidate, projection, score, reasonCode: 'GUIZHOU_BALANCED',
      rationale: `均衡：进攻权重${attack.toFixed(2)}，${projection.shanten}向听，大牌潜力${route.toFixed(2)}，风险${risk.toFixed(2)}。` };
  });
  return finishDecision(scored, GUIZHOU_BALANCED_VERSION);
}
