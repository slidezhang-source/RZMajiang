import TileFace from './TileFace';
import type { CSSProperties } from 'react';
import type { GameEffect } from '../state/gameReducer';
import { tileImage } from '../utils/tileMap';
import styles from './MoonEffect.module.css';

const seats = [[50, 71], [76, 48], [50, 26], [24, 48]] as const;

export default function MoonEffect({ effect, winner, source, title, description }: {
  effect: GameEffect; winner: number; source?: number; title: string; description: string;
}) {
  const [x, y] = seats[winner];
  const [fromX, fromY] = seats[source ?? winner];
  return <div className={styles.stage} data-effect-id={effect.id} data-effect-kind={effect.kind}
    role="status" aria-label={title + ' · ' + description} style={{
      '--x': x + '%', '--y': y + '%', '--from-x': fromX + '%', '--from-y': fromY + '%',
    } as CSSProperties}>
    {source !== undefined && <>
      <div className={styles.fracture}><i/><i/><i/></div>
      <div className={styles.wake}/>
    </>}
    <div className={styles.arrival}>
      <div className={styles.ring}/><div className={styles.ring}/>
      <div className={styles.moon}/><div className={styles.reflection}/>
      <TileFace src={tileImage(effect.card)} alt="" />
      <strong>{title}</strong>
    </div>
  </div>;
}
