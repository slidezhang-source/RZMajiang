import {isAllowedCard, isFlowerPig, missingSuitDistance} from '../config/game';
import { getDiLongWaitCard, getTingCards } from '../core/rules';
import {
  allCards,
  cardEq,
  cardKey,
  cardsToCountMap,
  isChangJi,
  type Card,
} from '../types/card';
import type { DecisionAction, DecisionSnapshot } from '../types/snapshot';
import type { CandidateFeatures } from './types';
import { calculateShanten } from './shanten';

export { calculateShanten } from './shanten';

const UNIQUE_TILES = allCards().filter((card, index, cards) => (
  cards.findIndex(candidate => cardEq(candidate, card)) === index
));

export interface CandidateFeatureContext {
  meldCount: number;
  visibleCounts: Map<string, number>;
  pressure: number;
  earlyFactor: number;
  discardedChickenKeys: Set<string>;
}

function fixedMeldCount(snapshot: DecisionSnapshot): number {
  return Math.floor(snapshot.self.pengArea.length / 3) + snapshot.self.gangArea.length;
}

function removeOne(cards: Card[], target: Card): Card[] | null {
  const index = cards.findIndex(card => cardEq(card, target));
  if (index < 0) return null;
  return [...cards.slice(0, index), ...cards.slice(index + 1)];
}

function allVisibleCards(snapshot: DecisionSnapshot): Card[] {
  return [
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

function waitMetrics(
  hand: Card[],
  meldCount: number,
  visibleCounts: Map<string, number>,
  extraWait: Card | null = null,
  snapshot?: DecisionSnapshot,
): { kinds: number; remaining: number } {
  let waits = getTingCards(hand, meldCount);
  if (extraWait && !waits.some(card => cardEq(card, extraWait))) waits.push(extraWait);
  if (snapshot) {
    const player = {...snapshot.self, hand, discardHistory:[], isTing:false, gameRules:snapshot.gameRules};
    waits = waits.filter(c => isAllowedCard(player,c) && !isFlowerPig(player,c));
  }
  return {
    kinds: waits.length,
    remaining: waits.reduce(
      (total, card) => total + remainingCount(card, visibleCounts),
      0,
    ),
  };
}

export function calculateUkeireMetrics(
  hand: Card[],
  meldCount: number,
  shanten: number,
  visibleCounts: Map<string, number>,
): { kinds: number; remaining: number } {
  let kinds = 0;
  let remaining = 0;
  for (const draw of UNIQUE_TILES) {
    const left = remainingCount(draw, visibleCounts);
    if (left <= 0) continue;
    const improves = calculateShanten([...hand, draw], meldCount) < shanten;
    if (improves) {
      kinds += 1;
      remaining += left;
    }
  }
  return { kinds, remaining };
}

function valuePotential(snapshot: DecisionSnapshot, concealed: Card[]): number {
  const allOwned = [
    ...concealed,
    ...snapshot.self.pengArea,
    ...snapshot.self.gangArea.flatMap(entry => entry.cards),
  ];
  const counts = cardsToCountMap(concealed);
  const pairs = [...counts.values()].filter(count => count >= 2).length;
  const triplets = [...counts.values()].filter(count => count >= 3).length;
  const suits = new Map<string, number>();
  for (const card of allOwned) suits.set(card.suit, (suits.get(card.suit) ?? 0) + 1);
  const flushRatio = allOwned.length === 0
    ? 0
    : Math.max(...suits.values()) / allOwned.length;
  const chickenCount = allOwned.filter(card => isChangJi(card)).length;
  return Math.min(1, flushRatio * 0.35 + pairs / 7 * 0.25 + triplets / 4 * 0.25 + chickenCount / 4 * 0.15);
}

function opponentPressure(snapshot: DecisionSnapshot): number {
  const declared = snapshot.opponents.filter(player => player.isBaoTing).length;
  const exposed = snapshot.opponents.reduce(
    (total, player) => total + Math.floor(player.pengArea.length / 3) + player.gangArea.length,
    0,
  );
  const lateGame = Math.max(0, 1 - snapshot.wallRemaining / 68);
  return Math.min(1, declared * 0.3 + exposed * 0.05 + lateGame * 0.35);
}

function hasChickenBeenDiscarded(context: CandidateFeatureContext, card: Card): boolean {
  return context.discardedChickenKeys.has(cardKey(card));
}

export function createCandidateFeatureContext(
  snapshot: DecisionSnapshot,
): CandidateFeatureContext {
  return {
    meldCount: fixedMeldCount(snapshot),
    visibleCounts: cardsToCountMap([...allVisibleCards(snapshot), ...allCards().filter(c => snapshot.gameRules && !snapshot.gameRules.allowedSuits.includes(c.suit))]),
    pressure: opponentPressure(snapshot),
    earlyFactor: Math.max(0, Math.min(1, snapshot.wallRemaining / 68)),
    discardedChickenKeys: new Set(
      Object.values(snapshot.discardsByPlayer)
        .flat()
        .filter(card => isChangJi(card))
        .map(cardKey),
    ),
  };
}

function emptyFeatures(
  snapshot: DecisionSnapshot,
  action: DecisionAction,
  context: CandidateFeatureContext,
): CandidateFeatures {
  const { pressure } = context;
  const commitment = action.type === 'peng' ? 0.45
    : action.type === 'ming_gang' || action.type === 'an_gang' || action.type === 'bu_gang' ? 0.7
      : action.type === 'bao_ting' ? 0.55
        : 0;
  const variance = action.type.includes('gang') ? 0.85
    : action.type === 'peng' ? 0.45
      : action.type === 'pass' ? 0.05
        : 0.2;
  return {
    winNow: action.type === 'hu',
    shantenAfter: null,
    isTingAfter: null,
    ukeireKinds: null,
    ukeireRemaining: null,
    waitKindsAfter: null,
    waitRemainingAfter: null,
    handValuePotential: valuePotential(snapshot, snapshot.self.hand),
    wouldChargeChicken: false,
    earlyChargeChickenValue: 0,
    tileRisk: pressure,
    opponentPressure: pressure,
    commitmentCost: commitment,
    variance,
  };
}

export function extractCandidateFeatures(
  snapshot: DecisionSnapshot,
  action: DecisionAction,
  context: CandidateFeatureContext = createCandidateFeatureContext(snapshot),
): CandidateFeatures {
  const base = emptyFeatures(snapshot, action, context);
  if (action.type !== 'discard' && action.type !== 'bao_ting') return base;

  const afterDiscard = removeOne(snapshot.self.hand, action.card);
  if (!afterDiscard) return base;
  const { earlyFactor, meldCount, pressure, visibleCounts } = context;
  const calculatedShanten = calculateShanten(afterDiscard, meldCount);
  const diLongWait = getDiLongWaitCard({
    ...snapshot.self,
    hand: afterDiscard,
    discardHistory: [],
    isTing: false,
  }, { enabledPatterns: snapshot.enabledPatterns ?? { diLong: false } });
  const waits = calculatedShanten <= 0 || diLongWait
    ? waitMetrics(afterDiscard, meldCount, visibleCounts, diLongWait, snapshot)
    : { kinds: 0, remaining: 0 };
  const isTingAfter = waits.kinds > 0;
  const shantenAfter = isTingAfter ? 0 : Math.max(calculatedShanten, missingSuitDistance({...snapshot.self,hand:afterDiscard,discardHistory:[],isTing:false,gameRules:snapshot.gameRules}));
  const ukeire = isTingAfter
    ? waits
    : calculateUkeireMetrics(afterDiscard, meldCount, Math.max(0, calculatedShanten), visibleCounts);
  const wouldChargeChicken = isChangJi(action.card)
    && !hasChickenBeenDiscarded(context, action.card);

  return {
    ...base,
    shantenAfter,
    isTingAfter,
    ukeireKinds: ukeire.kinds,
    ukeireRemaining: ukeire.remaining,
    waitKindsAfter: isTingAfter ? waits.kinds : 0,
    waitRemainingAfter: isTingAfter ? waits.remaining : 0,
    handValuePotential: valuePotential(snapshot, afterDiscard),
    wouldChargeChicken,
    earlyChargeChickenValue: wouldChargeChicken
      ? Math.max(-1, Math.min(1, earlyFactor * 0.8 - pressure * 0.5))
      : 0,
    tileRisk: Math.min(1, pressure + (wouldChargeChicken ? 0.25 : 0)),
    variance: wouldChargeChicken ? 0.8 : 0.2,
  };
}
