import TileFace from './TileFace';
import { useState, type CSSProperties } from 'react';
import type { Card } from '@engine/types/card';
import { tileImage } from '../utils/tileMap';
import styles from './GoldChickenReveal.module.css';

export default function GoldChickenReveal({ card, delayMs = 0 }: { card: Card; delayMs?: number }) {
  const [particles] = useState(() => Array.from({length:42}, () => {
    const angle = Math.random()*Math.PI*2;
    const radius = 32+Math.random()*53;
    return {'--x':`${Math.cos(angle)*radius}px`, '--y':`${Math.sin(angle)*radius}px`,
      '--mx':`${Math.cos(angle+.6)*(radius*.55)}px`, '--my':`${Math.sin(angle+.6)*(radius*.55)}px`,
      '--delay':`${1080+Math.random()*280}ms`, '--size':`${1.5+Math.random()*2.5}px`} as CSSProperties;
  }));
  return <div className={styles.reveal} style={{ '--reveal-delay': `${delayMs}ms` } as CSSProperties} data-fan-ji-choreography="tile-turn">
    <div className={styles.tile}>
      <div className={styles.back}><span>◆</span></div>
      <div className={styles.face}>
        <TileFace src={tileImage(card)} alt="" />
        <span className={styles.lacquer} />
        <TileFace className={styles.gilded} src={tileImage(card)} alt="" />
        <span className={styles.seal}>金</span>
        <span className={styles.shine}/>
      </div>
    </div>
    <div className={styles.particles}>{particles.map((style,i)=><i key={i} style={style}/>)}</div>
  </div>;
}
