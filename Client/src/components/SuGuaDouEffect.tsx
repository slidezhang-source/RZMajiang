import TileFace from './TileFace';
import { cardName, type Card } from '@engine/types/card';
import { tileImage } from '../utils/tileMap';
import styles from './SuGuaDouEffect.module.css';

export default function SuGuaDouEffect({card}:{card:Card}) {
  return <div className={styles.scene} data-motion="su_gua_dou">
    <div className={styles.art} aria-hidden="true">
      <span className={styles.glow}/>
      <svg viewBox="0 0 220 140" className={styles.rings} fill="none">
        <path className={styles.jade} pathLength="1" d="M61 109C12 86 41 22 105 22C177 22 201 72 164 108"/>
        <path className={styles.gold} pathLength="1" d="M50 113Q110 146 177 106M57 107Q110 132 168 103"/>
        <path className={styles.spark} d="M110 8V19M104 13H116M182 55V66M177 60H187"/>
      </svg>
      <div className={styles.tile}><TileFace src={tileImage(card)} alt={cardName(card)} draggable={false}/><span/></div>
      <span className={styles.seal}>素</span>
    </div>
    <strong>素瓜豆</strong>
    <small>无鸡 · 素胡</small>
  </div>;
}
