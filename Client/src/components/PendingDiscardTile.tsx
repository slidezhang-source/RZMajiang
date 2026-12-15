import TileFace from './TileFace';
import { useSeatIndex } from './TableSeats';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { cardKey, cardName } from '@engine/types/card';
import type { PlayerId } from '@engine/types/game';
import type { LogEntry, PendingDiscard, PlayerView } from '../state/gameReducer';
import { tileImage } from '../utils/tileMap';
import styles from './PendingDiscardTile.module.css';
import { animateDiscardHandoff } from './animateDiscardHandoff';
import { finishDiscardExit, PENDING_DISCARD_EXIT_MS, startDiscardExit, type VisibleDiscard } from './discardHandoff';

export type TablePosition = 'top' | 'right' | 'bottom' | 'left';
export const MIN_PENDING_DISCARD_VISIBLE_MS = 1000;
const DISCARD_RESOLUTION_GRACE_MS = 80;
type VisibleDiscardStatus = VisibleDiscard['status'];
const useClientLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export function relativeTablePosition(selfPlayerId: PlayerId, playerId: PlayerId): TablePosition {
  const offset = (playerId - selfPlayerId + 4) % 4;
  return (['bottom', 'right', 'top', 'left'] as const)[offset];
}

export default function PendingDiscardTile({
  discard,
  selfPlayerId,
  onComplete,
}: {
  discard: Omit<PendingDiscard, 'status'> & { status: VisibleDiscardStatus; id?: number; poolIndex?: number };
  selfPlayerId: PlayerId;
  onComplete?: (id: number) => void;
}) {
  const seatIndex = useSeatIndex();
  const position = (['bottom', 'right', 'top', 'left'] as const)[seatIndex(selfPlayerId, discard.playerId)];
  const image = useRef<HTMLSpanElement>(null);
  const motion = useRef<HTMLDivElement>(null);
  const { id, playerId, poolIndex, status } = discard;
  const key = cardKey(discard.card);
  useClientLayoutEffect(() => {
    if (status !== 'returning' || id === undefined || !onComplete || !motion.current || !image.current) return;
    const table = image.current.closest('[data-game-table]');
    const target = () => table?.querySelector<HTMLSpanElement>(
      `[data-discard-slot="${poolIndex}"][data-player-id="${playerId}"][data-card-key="${key}"][data-discard-hidden]`,
    ) ?? null;
    return animateDiscardHandoff(motion.current, image.current, target, position === 'left' || position === 'right',
      () => onComplete(id));
  }, [id, key, onComplete, playerId, poolIndex, position, status]);

  return (
    <div
      className={`${styles.pending} ${styles[position]} ${styles[status === 'returning' ? 'waiting' : status]}`}
      data-pending-discard={status}
      data-discard-event={id}
      data-pending-slot={poolIndex}
      data-player-id={discard.playerId}
      aria-label={discard.status === 'waiting' ? `${cardName(discard.card)}，等待碰杠胡响应` : undefined}
      aria-hidden={discard.status !== 'waiting' || undefined}
    >
      <div className={styles.motion} ref={motion}>
        <TileFace
          ref={image}
          data-player-id={playerId}
          src={tileImage(discard.card)}
          alt={`刚打出的${cardName(discard.card)}`}
          data-card-key={key}
          draggable={false}
        />
      </div>
    </div>
  );
}

function matchesPending(discard: Pick<VisibleDiscard, 'playerId' | 'card'>, pending: PendingDiscard | null): boolean {
  return Boolean(pending
    && pending.status === 'waiting'
    && pending.playerId === discard.playerId
    && cardKey(pending.card) === cardKey(discard.card));
}

export function claimedDiscardEventIds(logEntries: LogEntry[]): ReadonlySet<number> {
  const claimed = new Set<number>();
  let latestDiscard: (LogEntry & { card: NonNullable<LogEntry['card']> }) | null = null;
  for (const entry of logEntries) {
    if (entry.action === 'discard' && entry.card) {
      latestDiscard = entry as LogEntry & { card: NonNullable<LogEntry['card']> };
      continue;
    }
    if (!latestDiscard) continue;
    if (entry.action === 'draw') {
      latestDiscard = null;
      continue;
    }
    if (
      entry.card
      && ['peng', 'ming_gang', 'dian_pao_hu'].includes(entry.action)
      && cardKey(entry.card) === cardKey(latestDiscard.card)
    ) {
      claimed.add(latestDiscard.id);
      latestDiscard = null;
    }
  }
  return claimed;
}

/**
 * 弃牌展示独立于牌局响应状态：每张牌至少停留一秒，快速托管时允许多家同时显示。
 */
export function usePendingDiscards({
  logEntries,
  pendingDiscard,
  players,
  restoredThroughLogId,
}: {
  logEntries: LogEntry[];
  pendingDiscard: PendingDiscard | null;
  players: PlayerView[];
  restoredThroughLogId?: number;
}) {
  const discardEntries = useMemo(
    () => logEntries.filter((entry): entry is LogEntry & { card: NonNullable<LogEntry['card']> } => (
      entry.action === 'discard' && Boolean(entry.card)
    )),
    [logEntries],
  );
  const [visible, setVisible] = useState<VisibleDiscard[]>([]);
  const seenIds = useRef(new Set<number>());
  const timers = useRef(new Map<number, number>());
  const claimedIds = useMemo(() => claimedDiscardEventIds(logEntries), [logEntries]);
  const latestEntry = discardEntries.at(-1);
  const latestPoolIndex = (players.find(player => player.id === latestEntry?.player)?.discards.length ?? 0) - 1;
  const activeId = latestEntry
    && matchesPending({ playerId: latestEntry.player, card: latestEntry.card }, pendingDiscard)
    && (latestEntry.discardPoolIndex === undefined || latestEntry.discardPoolIndex === latestPoolIndex)
    ? latestEntry.id : null;
  const exitClaims = useRef(claimedIds);

  useClientLayoutEffect(() => {
    exitClaims.current = claimedIds;
  }, [claimedIds]);

  const complete = useCallback((id: number) => {
    timers.current.delete(id);
    setVisible(current => finishDiscardExit(current, id));
  }, []);

  const clearTimers = useCallback(() => {
    timers.current.forEach(timer => window.clearTimeout(timer));
    timers.current.clear();
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  useClientLayoutEffect(() => {
    if (discardEntries.length === 0) {
      clearTimers();
      seenIds.current.clear();
      setVisible(current => current.length === 0 ? current : []);
      return;
    }
    const additions = discardEntries
      .filter(entry => !seenIds.current.has(entry.id) && (
        restoredThroughLogId === undefined || entry.id > restoredThroughLogId
        || entry.id === activeId
      ))
      .map(entry => {
        seenIds.current.add(entry.id);
        return {
          id: entry.id,
          playerId: entry.player,
          card: entry.card,
          poolIndex: entry.discardPoolIndex ?? (entry.id === activeId ? latestPoolIndex : undefined),
          status: 'waiting' as const,
          shownAt: performance.now(),
        };
      });
    if (additions.length > 0) setVisible(current => [...current, ...additions]);
  }, [activeId, clearTimers, discardEntries, latestPoolIndex, restoredThroughLogId]);

  useEffect(() => {
    const now = performance.now();
    if (activeId !== null) {
      const activeTimers = timers.current.get(activeId);
      if (activeTimers !== undefined) window.clearTimeout(activeTimers);
      timers.current.delete(activeId);
    }
    visible.forEach(discard => {
      if (discard.status !== 'waiting' || discard.id === activeId || timers.current.has(discard.id)) return;
      const releaseAt = Math.max(now + DISCARD_RESOLUTION_GRACE_MS, discard.shownAt + MIN_PENDING_DISCARD_VISIBLE_MS);
      const leave = () => {
        const remaining = releaseAt - performance.now();
        if (remaining > 0) {
          timers.current.set(discard.id, window.setTimeout(leave, Math.ceil(remaining)));
          return;
        }
        const claimed = exitClaims.current.has(discard.id);
        setVisible(current => startDiscardExit(current, discard.id, claimed));
        if (claimed) {
          const removeTimer = window.setTimeout(() => complete(discard.id), PENDING_DISCARD_EXIT_MS);
          timers.current.set(discard.id, removeTimer);
        }
      };
      timers.current.set(discard.id, window.setTimeout(leave, Math.ceil(releaseAt - now)));
    });
  }, [activeId, complete, visible]);

  return { visible, claimedIds, complete };
}

export function PendingDiscardList({
  discards,
  selfPlayerId,
  onComplete,
}: {
  discards: VisibleDiscard[];
  selfPlayerId: PlayerId;
  onComplete?: (id: number) => void;
}) {
  return <div className={styles.layer} data-visible-discard-count={discards.length} aria-live="polite">
    {discards.map(discard => (
      <PendingDiscardTile key={discard.id} discard={discard} selfPlayerId={selfPlayerId} onComplete={onComplete} />
    ))}
  </div>;
}
