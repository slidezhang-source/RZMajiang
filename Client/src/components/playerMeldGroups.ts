import type { Card } from '@engine/types/card';
import type { GangEntry, GangType } from '@engine/types/game';

export type PlayerMeldGroup =
  | { kind: 'peng'; cards: Card[] }
  | { kind: 'gang'; gangType: GangType; cards: Card[]; fromPlayer?: GangEntry['fromPlayer'] };

/** 将 reducer 中的平铺碰牌数据整理成可直接展示的副露组。 */
export function buildPlayerMeldGroups(
  pengCards: Card[],
  gangEntries: GangEntry[],
): PlayerMeldGroup[] {
  const groups: PlayerMeldGroup[] = [];

  for (let index = 0; index < pengCards.length; index += 3) {
    const cards = pengCards.slice(index, index + 3);
    if (cards.length > 0) groups.push({ kind: 'peng', cards });
  }

  for (const entry of gangEntries) {
    groups.push({
      kind: 'gang',
      gangType: entry.type,
      cards: entry.cards,
      ...(entry.fromPlayer !== undefined ? { fromPlayer: entry.fromPlayer } : {}),
    });
  }

  return groups;
}
