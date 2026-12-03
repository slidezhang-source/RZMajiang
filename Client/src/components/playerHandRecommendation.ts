import { cardEq, type Card } from '@engine/types/card';
import type { BaoTingAction, DiscardAction } from '@engine/types/action';

export type RecommendedHandAction = DiscardAction | BaoTingAction;

export function recommendedDiscardIndex(
  hand: Card[],
  lastDrawnIndex: number | null,
  recommendedAction: RecommendedHandAction | null,
): number | null {
  if (!recommendedAction) return null;
  if (
    lastDrawnIndex !== null
    && lastDrawnIndex >= 0
    && lastDrawnIndex < hand.length
    && cardEq(hand[lastDrawnIndex], recommendedAction.card)
  ) {
    return lastDrawnIndex;
  }
  const firstMatch = hand.findIndex(card => cardEq(card, recommendedAction.card));
  return firstMatch >= 0 ? firstMatch : null;
}
