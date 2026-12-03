import {useSeatIndex} from './TableSeats';
import type { CSSProperties } from 'react';
import type { PlayerId } from '@engine/types/game';
import styles from './KongSourceArrow.module.css';

export default function KongSourceArrow({ player, source, selfPlayerId }: { player: PlayerId; source: PlayerId; selfPlayerId: PlayerId }) {
  const seats = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  const seatIndex = useSeatIndex();
  const from = seats[seatIndex(selfPlayerId, player)];
  const to = seats[seatIndex(selfPlayerId, source)];
  const angle = Math.atan2(to[1] - from[1], to[0] - from[0]) * 180 / Math.PI;
  return <span className={styles.arrow} role="img" aria-label={`放杠来源：玩家${'ABCD'[source]}`} data-kong-source={source}
    style={{ '--arrow-angle': `${angle}deg` } as CSSProperties}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9H13V4L22 12 13 20V15H4Z" /></svg></span>;
}
