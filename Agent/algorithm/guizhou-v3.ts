import {
  GUIZHOU_CONSERVATIVE_V3_VERSION,
  type AgentDecisionRequest,
} from '../../Engine/agent/types';
import type { DecisionSnapshot } from '../../Engine/types/snapshot';
import { cardEq, cardKey, cardsToCountMap, type Card } from '../../Engine/types/card';
import { projectCandidate, projectedDiscardOptions, projectionFor } from './metrics';
import { finishDecision, winDecision } from './scoring';
import type { ActionProjection } from './types';

export { GUIZHOU_CONSERVATIVE_V3_VERSION } from '../../Engine/agent/types';

/** Public information heuristic, not a calibrated probability or furiten rule. */
export function conservativeTileDanger(snapshot: DecisionSnapshot, card: Card): number {
  const visible = cardsToCountMap([
    ...snapshot.self.hand, ...snapshot.self.pengArea,
    ...snapshot.self.gangArea.flatMap(g => g.cards),
    ...Object.values(snapshot.discardsByPlayer).flat(),
    ...snapshot.opponents.flatMap(p => [...p.pengArea, ...p.gangArea.flatMap(g => g.cards)]),
  ]);
  return publicTileDanger(visible, snapshot.opponents.map(p => ({
    isBaoTing: p.isBaoTing, meldCount: p.pengArea.length / 3 + p.gangArea.length,
    discards: snapshot.discardsByPlayer[p.id],
  })), snapshot.wallRemaining, card);
}

export function publicTileDanger(
  visible: ReadonlyMap<string, number>,
  opponents: readonly { isBaoTing: boolean; meldCount: number; discards: Card[] }[],
  wallRemaining: number,
  card: Card,
): number {
  const unseen = (rank: number) => rank < 1 || rank > 9 ? 0
    : Math.max(0, 4 - (visible.get(cardKey({ ...card, rank })) ?? 0));
  const pair = unseen(card.rank) / 4;
  const sequence = (unseen(card.rank - 2) * unseen(card.rank - 1)
    + unseen(card.rank - 1) * unseen(card.rank + 1)
    + unseen(card.rank + 1) * unseen(card.rank + 2)) / 48;
  return Math.max(0, ...opponents.map(p => {
    const melds = p.meldCount;
    const pressure = Math.min(1, (p.isBaoTing ? 0.7 : 0)
      + melds * 0.13 + (1 - Math.min(1, wallRemaining / 68)) * 0.35);
    // An opponent's prior discard is evidence, never guaranteed safety in this ruleset.
    const discarded = p.discards.some(c => cardEq(c, card));
    return pressure * (0.2 + pair * 0.4 + sequence * 0.4) * (discarded ? 0.8 : 1);
  }));
}

function speedScore(p: ActionProjection, danger: number): number {
  // Bounded secondary terms cannot buy an extra shanten in ordinary play.
  return -p.shanten * 5000 + (p.isTing ? 6500 : 0)
    + (p.isTing ? Math.min(1600, p.waitRemaining * 110 + p.waitKinds * 35)
      : Math.min(1400, p.ukeireRemaining * 22 + p.ukeireKinds * 12))
    - danger * 1800;
}

export function decideConservativeV3(request: AgentDecisionRequest) {
  const win = winDecision(request.snapshot, GUIZHOU_CONSERVATIVE_V3_VERSION, request.strategy.profile);
  if (win) return win;
  const snapshot = request.snapshot;
  const riskCache = new Map<string, number>();
  const tileDanger = (card: Card) => {
    const key = cardKey(card);
    if (!riskCache.has(key)) riskCache.set(key, conservativeTileDanger(snapshot, card));
    return riskCache.get(key)!;
  };
  const scored = request.candidates.map(candidate => {
    const action = candidate.action;
    let projection: ActionProjection;
    let danger = 0;
    if (action.type === 'discard' || action.type === 'bao_ting' || action.type === 'bu_gang') {
      danger = tileDanger(action.card);
    }
    if (action.type === 'peng') {
      let removed = 0;
      const hand = snapshot.self.hand.filter(c => {
        if (removed < 2 && cardEq(c, action.discard)) { removed++; return false; }
        return true;
      });
      const melds = {
        pengArea: [...snapshot.self.pengArea, action.discard, action.discard, action.discard],
        gangArea: snapshot.self.gangArea,
      };
      const options = projectedDiscardOptions(snapshot, { ...melds, hand }).map(card => {
        const index = hand.findIndex(c => cardEq(c, card));
        const p = projectionFor(snapshot, {
          hand: hand.filter((_, i) => i !== index),
          ...melds,
        }, 0, 0, 0);
        const risk = tileDanger(card);
        return { p, risk, score: speedScore(p, risk) };
      }).sort((a, b) => b.score - a.score);
      if (options[0]) { projection = options[0].p; danger = options[0].risk; }
      else projection = projectCandidate(snapshot, candidate);
    } else projection = projectCandidate(snapshot, candidate);
    let score = speedScore(projection, danger);
    // A small tempo reward admits useful equal-shanten calls without paying for big hands.
    if (action.type === 'peng') score += 200;
    if (action.type.includes('gang')) score += snapshot.self.hasTongXingZheng ? 100 : 500;
    if (action.type === 'bao_ting') score += 400;
    if (candidate.features.wouldChargeChicken && !projection.isTing) score -= 180;
    // Fold only against explicit declarations with a poor hand and a genuinely safer option.
    if (snapshot.opponents.some(p => p.isBaoTing) && projection.shanten >= 2) score -= danger * 9000;
    return { candidate, projection, score, reasonCode: 'GUIZHOU_V3_SPEED_SAFETY',
      rationale: `V3：${projection.shanten}向听，听张余量${projection.waitRemaining}，进张${projection.ukeireRemaining}；公开信息风险${danger.toFixed(2)}。` };
  });
  return finishDecision(scored, GUIZHOU_CONSERVATIVE_V3_VERSION);
}
