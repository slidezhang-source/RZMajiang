import {useSeatIndex} from './TableSeats';
import type { PlayerId } from '@engine/types/game';
import styles from './TurnIndicator.module.css';

const LABELS: Record<PlayerId, string> = {
  0: '玩家A正在出牌',
  1: '玩家B正在出牌',
  2: '玩家C正在出牌',
  3: '玩家D正在出牌',
};

interface Props {
  player: PlayerId | null;
  selfPlayerId: PlayerId;
  prompt?: string;
}

export default function TurnIndicator({ player, selfPlayerId, prompt }: Props) {
  const seatIndex = useSeatIndex();
  if (player === null) return null;
  const relativePosition = seatIndex(selfPlayerId, prompt ? selfPlayerId : player);
  const label = player === selfPlayerId ? '你正在出牌' : LABELS[player];

  return (
    <div className={`${styles.indicator} ${prompt ? styles.actionRequired : ''}`} aria-label={prompt ?? label} role="status">
      {prompt && <span className={styles.label}>{prompt}</span>}
      <span className={`${styles.arrow} ${styles[`player${relativePosition}`]}`} aria-hidden="true">➤</span>
    </div>
  );
}
