import type { PlayerId } from '@engine/types/game';
import type { DecisionSnapshot } from '@engine/types/snapshot';

export type SnapshotViewMode = 'player' | 'all';

export function snapshotsForView(
  snapshots: DecisionSnapshot[],
  mode: SnapshotViewMode,
  playerId: PlayerId,
): DecisionSnapshot[] {
  if (mode === 'all') return snapshots;
  return snapshots.filter(snapshot => snapshot.playerId === playerId);
}
