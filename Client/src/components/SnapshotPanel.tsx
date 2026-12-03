import { useEffect, useRef, useState } from 'react';
import { cardName } from '@engine/types/card';
import type { DecisionSnapshot } from '@engine/types/snapshot';
import type { PlayerId } from '@engine/types/game';
import {
  downloadSnapshotsAsYaml,
  snapshotFileName,
} from '../utils/snapshotYaml';
import {
  snapshotsForView,
  type SnapshotViewMode,
} from './snapshotPanelState';
import styles from './SnapshotPanel.module.css';

const PLAYER_NAMES: Record<PlayerId, string> = {
  0: '玩家A',
  1: '玩家B',
  2: '玩家C',
  3: '玩家D',
};

interface Props {
  snapshots: DecisionSnapshot[];
  playerId: PlayerId;
  open: boolean;
}

export default function SnapshotPanel({ snapshots, playerId, open }: Props) {
  const [viewMode, setViewMode] = useState<SnapshotViewMode>('all');
  const listRef = useRef<HTMLDivElement>(null);
  const visibleSnapshots = snapshotsForView(snapshots, viewMode, playerId);
  const playerName = (id: PlayerId) => id === playerId ? '你' : PLAYER_NAMES[id];

  useEffect(() => {
    if (open && listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [visibleSnapshots.length, open, viewMode]);

  if (!open) return null;

  return (
    <section className={styles.panel} aria-label="决策快照列表">
      <div className={styles.header}>
        <div className={styles.heading}>
          <span className={styles.title}>决策快照</span>
          <span className={styles.count}>{visibleSnapshots.length}</span>
        </div>
        <div className={styles.headerActions}>
          <div className={styles.viewSwitch} aria-label="快照显示范围">
            <button
              type="button"
              className={viewMode === 'player' ? styles.viewActive : styles.viewOption}
              aria-pressed={viewMode === 'player'}
              onClick={() => setViewMode('player')}
            >
              玩家
            </button>
            <button
              type="button"
              className={viewMode === 'all' ? styles.viewActive : styles.viewOption}
              aria-pressed={viewMode === 'all'}
              onClick={() => setViewMode('all')}
            >
              完整
            </button>
          </div>
          <button
            type="button"
            className={styles.exportAll}
            disabled={visibleSnapshots.length === 0}
            onClick={() => downloadSnapshotsAsYaml(visibleSnapshots, snapshotFileName())}
          >
            全部导出
          </button>
        </div>
      </div>

      <div className={styles.list} ref={listRef}>
        {visibleSnapshots.length === 0 && (
          <div className={styles.empty}>等待引擎触发快照…</div>
        )}
        {visibleSnapshots.map(snapshot => (
          <div className={styles.entry} key={snapshot.decisionId}>
            <div className={styles.entryInfo}>
              <span className={styles.sequence}>#{snapshot.decisionId}</span>
              <span className={styles.player}>{playerName(snapshot.playerId)}</span>
              <span className={styles.context}>{snapshotLabel(snapshot)}</span>
            </div>
            <button
              type="button"
              className={styles.exportButton}
              onClick={() => downloadSnapshotsAsYaml([snapshot], snapshotFileName(snapshot))}
              title={`导出快照 #${snapshot.decisionId}`}
            >
              导出
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}

function snapshotLabel(snapshot: DecisionSnapshot): string {
  if (snapshot.decisionContext.kind === 'opening_exchange') return '开局换牌';
  if (snapshot.decisionContext.kind === 'discard_response') {
    return `响应 ${cardName(snapshot.decisionContext.discard.card)}`;
  }
  if (snapshot.decisionContext.drawnCard) {
    return `摸牌 ${cardName(snapshot.decisionContext.drawnCard)}`;
  }
  return '出牌决策';
}
