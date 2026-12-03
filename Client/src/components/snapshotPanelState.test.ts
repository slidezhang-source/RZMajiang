import { describe, expect, it } from 'vitest';
import type { DecisionSnapshot } from '@engine/types/snapshot';
import { snapshotsForView } from './snapshotPanelState';

describe('snapshotsForView', () => {
  const snapshots = [
    { decisionId: 1, playerId: 0 },
    { decisionId: 2, playerId: 1 },
    { decisionId: 3, playerId: 0 },
  ] as DecisionSnapshot[];

  it('玩家模式只保留指定玩家的快照', () => {
    expect(snapshotsForView(snapshots, 'player', 0).map(item => item.decisionId))
      .toEqual([1, 3]);
  });

  it('完整模式保留全部快照', () => {
    expect(snapshotsForView(snapshots, 'all', 0)).toBe(snapshots);
  });
});
