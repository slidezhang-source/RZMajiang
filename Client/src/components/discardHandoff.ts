import { cardEq, type Card } from '@engine/types/card';
import type { PlayerId } from '@engine/types/game';
import type { PendingDiscard } from '../state/gameReducer';

export interface VisibleDiscard extends Omit<PendingDiscard, 'status'> {
  id: number;
  poolIndex?: number;
  shownAt: number;
  status: PendingDiscard['status'] | 'claimed';
}

export const PENDING_DISCARD_EXIT_MS = 340;

export function discardExitDuration(reducedMotion: boolean): number {
  return reducedMotion ? 1 : 300;
}

export function startDiscardExit(discards: VisibleDiscard[], id: number, claimed: boolean): VisibleDiscard[] {
  return discards.map(discard => discard.id === id
    ? { ...discard, status: claimed ? 'claimed' : 'returning' }
    : discard);
}

export function finishDiscardExit(discards: VisibleDiscard[], id: number): VisibleDiscard[] {
  return discards.filter(discard => discard.id !== id);
}

export function hiddenDiscardIndexes(
  discards: VisibleDiscard[],
  playerId: PlayerId,
  cards: Card[],
  pending: PendingDiscard | null,
  claimedIds?: ReadonlySet<number>,
): Set<number> {
  const hidden = new Set<number>();
  for (const discard of discards) {
    const index = discard.poolIndex;
    if (discard.playerId === playerId && index !== undefined
      && discard.status !== 'claimed' && !claimedIds?.has(discard.id)
      && cards[index] && cardEq(cards[index], discard.card)) {
      hidden.add(index);
    }
  }

  // 本地队列先更新响应状态，随后才记录出牌日志。
  const lastIndex = cards.length - 1;
  if (pending?.status === 'waiting' && pending.playerId === playerId
    && cards[lastIndex] && cardEq(cards[lastIndex], pending.card)) {
    hidden.add(lastIndex);
  }
  return hidden;
}
