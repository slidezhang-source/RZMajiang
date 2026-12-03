import { preferMissingSuitActions } from '../../Engine/agent/missingSuit';
import {isAllowedCard, isFlowerPig, missingSuitDistance} from '../../Engine/config/game';
import {
  calculateShanten,
  calculateUkeireMetrics,
} from '../../Engine/agent/features';
import { getDiLongWaitCard, getTingCards } from '../../Engine/core/rules';
import {
  allCards,
  cardEq,
  cardKey,
  cardsToCountMap,
  type Card,
} from '../../Engine/types/card';
import type { GangEntry } from '../../Engine/types/game';
import type { DecisionAction, DecisionSnapshot } from '../../Engine/types/snapshot';
import type { AgentActionCandidate } from '../../Engine/agent/types';
import type { ActionProjection, PatternPotential } from './types';

interface ProjectedHand {
  hand: Card[];
  pengArea: Card[];
  gangArea: GangEntry[];
}

export function projectCandidate(
  snapshot: DecisionSnapshot,
  candidate: AgentActionCandidate,
): ActionProjection {
  const action = candidate.action;
  if (action.type === 'discard' || action.type === 'bao_ting') {
    const features = candidate.features;
    if (features.shantenAfter !== null) {
      const hand = removeCopies(snapshot.self.hand, action.card, 1) ?? snapshot.self.hand;
      return {
        shanten: features.shantenAfter,
        isTing: features.isTingAfter === true,
        waitKinds: features.waitKindsAfter ?? 0,
        waitRemaining: features.waitRemainingAfter ?? 0,
        ukeireKinds: features.ukeireKinds ?? 0,
        ukeireRemaining: features.ukeireRemaining ?? 0,
        pattern: patternPotential({ hand, pengArea: snapshot.self.pengArea, gangArea: snapshot.self.gangArea }),
        tileRisk: features.tileRisk,
        commitmentCost: features.commitmentCost,
        variance: features.variance,
      };
    }
    const hand = removeCopies(snapshot.self.hand, action.card, 1) ?? snapshot.self.hand;
    return projectionFor(snapshot, {
      hand,
      pengArea: snapshot.self.pengArea,
      gangArea: snapshot.self.gangArea,
    }, candidate.features.tileRisk, candidate.features.commitmentCost, candidate.features.variance);
  }

  if (action.type === 'peng') {
    const hand = removeCopies(snapshot.self.hand, action.discard, 2);
    if (!hand) return currentProjection(snapshot, candidate);
    const projected: ProjectedHand = {
      hand,
      pengArea: [...snapshot.self.pengArea, action.discard, action.discard, action.discard],
      gangArea: snapshot.self.gangArea,
    };
    return bestForcedDiscardProjection(snapshot, projected, candidate);
  }

  if (action.type === 'ming_gang') {
    const hand = removeCopies(snapshot.self.hand, action.discard, 3);
    if (!hand) return currentProjection(snapshot, candidate);
    return projectionFor(snapshot, {
      hand,
      pengArea: snapshot.self.pengArea,
      gangArea: [...snapshot.self.gangArea, {
        type: 'ming',
        cards: [action.discard, action.discard, action.discard, action.discard],
        fromPlayer: action.respondingTo.playerId,
      }],
    }, candidate.features.tileRisk, candidate.features.commitmentCost, candidate.features.variance);
  }

  if (action.type === 'an_gang') {
    const hand = removeCopies(snapshot.self.hand, action.cards[0], 4);
    if (!hand) return currentProjection(snapshot, candidate);
    return projectionFor(snapshot, {
      hand,
      pengArea: snapshot.self.pengArea,
      gangArea: [...snapshot.self.gangArea, { type: 'an', cards: [...action.cards] }],
    }, candidate.features.tileRisk, candidate.features.commitmentCost, candidate.features.variance);
  }

  if (action.type === 'bu_gang') {
    const hand = removeCopies(snapshot.self.hand, action.card, 1);
    if (!hand) return currentProjection(snapshot, candidate);
    const pengArea = removeCopies(snapshot.self.pengArea, action.card, 3) ?? snapshot.self.pengArea;
    return projectionFor(snapshot, {
      hand,
      pengArea,
      gangArea: [...snapshot.self.gangArea, {
        type: 'bu',
        cards: [action.card, action.card, action.card, action.card],
      }],
    }, candidate.features.tileRisk, candidate.features.commitmentCost, candidate.features.variance);
  }

  return currentProjection(snapshot, candidate);
}

function currentProjection(
  snapshot: DecisionSnapshot,
  candidate: AgentActionCandidate,
): ActionProjection {
  return projectionFor(snapshot, {
    hand: snapshot.self.hand,
    pengArea: snapshot.self.pengArea,
    gangArea: snapshot.self.gangArea,
  }, candidate.features.tileRisk, candidate.features.commitmentCost, candidate.features.variance);
}

function bestForcedDiscardProjection(
  snapshot: DecisionSnapshot,
  projected: ProjectedHand,
  candidate: AgentActionCandidate,
): ActionProjection {
  const options = projectedDiscardOptions(snapshot, projected).map(card => {
    const hand = removeCopies(projected.hand, card, 1) ?? projected.hand;
    return projectionFor(
      snapshot,
      { ...projected, hand },
      candidate.features.tileRisk,
      0.55,
      candidate.features.variance,
    );
  });
  if (options.length === 0) {
    return projectionFor(
      snapshot,
      projected,
      candidate.features.tileRisk,
      0.55,
      candidate.features.variance,
    );
  }
  return options.sort(compareProjection)[0];
}

function compareProjection(left: ActionProjection, right: ActionProjection): number {
  if (left.shanten !== right.shanten) return left.shanten - right.shanten;
  if (left.waitRemaining !== right.waitRemaining) return right.waitRemaining - left.waitRemaining;
  if (left.ukeireRemaining !== right.ukeireRemaining) return right.ukeireRemaining - left.ukeireRemaining;
  return right.pattern.guizhou - left.pattern.guizhou;
}

export function projectionFor(
  snapshot: DecisionSnapshot,
  projected: ProjectedHand,
  tileRisk: number,
  commitmentCost: number,
  variance: number,
): ActionProjection {
  const meldCount = Math.floor(projected.pengArea.length / 3) + projected.gangArea.length;
  const visibleCounts = cardsToCountMap(allVisibleCards(snapshot));
  const calculatedShanten = calculateShanten(projected.hand, meldCount);
  const diLongWait = getDiLongWaitCard({
    ...snapshot.self,
    hand: projected.hand,
    pengArea: projected.pengArea,
    gangArea: projected.gangArea,
    discardHistory: [],
    isTing: false,
  }, { enabledPatterns: snapshot.enabledPatterns ?? { diLong: false } });
  let waits = calculatedShanten <= 0 ? getTingCards(projected.hand, meldCount) : [];
  if (diLongWait && !waits.some(card => cardEq(card, diLongWait))) waits.push(diLongWait);
  const player = {...snapshot.self, ...projected, discardHistory:[], isTing:false, gameRules:snapshot.gameRules};
  waits = waits.filter(c=>isAllowedCard(player,c) && !isFlowerPig(player,c));
  const isTing = waits.length > 0;
  const shanten = isTing ? 0 : Math.max(calculatedShanten, missingSuitDistance(player));
  const waitRemaining = waits.reduce(
    (total, card) => total + remainingCount(card, visibleCounts),
    0,
  );
  const ukeire = isTing
    ? { kinds: waits.length, remaining: waitRemaining }
    : calculateUkeireMetrics(projected.hand, meldCount, Math.max(0, calculatedShanten), visibleCounts);
  return {
    shanten,
    isTing,
    waitKinds: waits.length,
    waitRemaining,
    ukeireKinds: ukeire.kinds,
    ukeireRemaining: ukeire.remaining,
    pattern: patternPotential(projected),
    tileRisk,
    commitmentCost,
    variance,
  };
}

export function patternPotential(projected: ProjectedHand): PatternPotential {
  const allOwned = [
    ...projected.hand,
    ...projected.pengArea,
    ...projected.gangArea.flatMap(entry => entry.cards),
  ];
  const counts = cardsToCountMap(projected.hand);
  const countValues = [...counts.values()];
  const pairs = countValues.filter(count => count >= 2).length;
  const triplets = countValues.filter(count => count >= 3).length
    + Math.floor(projected.pengArea.length / 3)
    + projected.gangArea.length;
  const exposedMelds = Math.floor(projected.pengArea.length / 3)
    + projected.gangArea.filter(entry => entry.type !== 'an').length;
  const suitCounts = new Map<string, number>();
  for (const card of allOwned) suitCounts.set(card.suit, (suitCounts.get(card.suit) ?? 0) + 1);
  const fullFlush = allOwned.length === 0 ? 0 : Math.max(...suitCounts.values()) / allOwned.length;
  const sevenPairs = exposedMelds > 0 ? 0 : Math.min(1, pairs / 7);
  const allPungs = Math.min(1, (triplets + Math.min(1, pairs) * 0.65) / 4.65);
  const concealed = exposedMelds === 0 ? 1 : Math.max(0, 1 - exposedMelds / 4);
  return {
    fullFlush,
    sevenPairs,
    allPungs,
    concealed,
    guizhou: clamp(
      fullFlush * 0.34
      + sevenPairs * 0.28
      + allPungs * 0.28
      + concealed * 0.1,
    ),
  };
}

function allVisibleCards(snapshot: DecisionSnapshot): Card[] {
  return [
    ...allCards().filter(c=>snapshot.gameRules && !snapshot.gameRules.allowedSuits.includes(c.suit)),
    ...snapshot.self.hand,
    ...snapshot.self.pengArea,
    ...snapshot.self.gangArea.flatMap(entry => entry.cards),
    ...Object.values(snapshot.discardsByPlayer).flat(),
    ...snapshot.opponents.flatMap(player => [
      ...player.pengArea,
      ...player.gangArea.flatMap(entry => entry.cards),
    ]),
  ];
}

function remainingCount(card: Card, visibleCounts: Map<string, number>): number {
  return Math.max(0, 4 - (visibleCounts.get(cardKey(card)) ?? 0));
}

/** 碰后评分应使用 AI 下一手实际会考虑的弃牌。 */
export function projectedDiscardOptions(snapshot: DecisionSnapshot, projected: ProjectedHand): Card[] {
  const cards = [...new Map(projected.hand.map(card => [cardKey(card), card])).values()];
  return preferMissingSuitActions({ ...snapshot, self: { ...snapshot.self, ...projected } }, cards,
    card => ({ type: 'discard', card }));
}

export function removeCopies(cards: Card[], target: Card, count: number): Card[] | null {
  const result = [...cards];
  for (let index = 0; index < count; index += 1) {
    const position = result.findIndex(card => cardEq(card, target));
    if (position < 0) return null;
    result.splice(position, 1);
  }
  return result;
}

function clamp(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export function actionCard(action: DecisionAction): Card | null {
  switch (action.type) {
    case 'discard':
    case 'bao_ting':
    case 'bu_gang': return action.card;
    case 'peng':
    case 'ming_gang': return action.discard;
    case 'an_gang': return action.cards[0];
    case 'hu': return action.card;
    case 'exchange':
    case 'pass': return null;
  }
}
