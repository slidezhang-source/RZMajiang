import TileFace from './TileFace';
import { useId, type CSSProperties } from 'react';
import { cardName, type Card } from '@engine/types/card';
import { tileImage } from '../utils/tileMap';
import styles from './ChickenCeremony.module.css';

export default function ChickenCeremony({ card, mode, direction = [1, 0] }: {
  card: Card;
  mode: 'charge' | 'escape' | 'receive';
  direction?: readonly [number, number];
}) {
  const id = useId().replace(/:/g, '');
  const kind = mode === 'charge' ? 'chong_feng_ji' : 'responsibility_ji';
  return <div className={`${styles.scene} ${styles[mode]}`} data-motion={kind} data-chicken-role={mode}
    style={{ '--dx': `${direction[0] * 135}px`, '--dy': `${direction[1] * 90}px`, '--face': direction[0] < 0 ? -1 : 1 } as CSSProperties}>
    <div className={styles.sun} />
    <div className={styles.ground} />
    <div className={styles.traveler}>
      <div className={styles.facing}>
        <svg viewBox="0 0 200 155" className={styles.chicken} aria-hidden="true">
          <defs>
            <linearGradient id={`${id}-body`} x2=".5" y2="1"><stop stopColor="#fff9e0"/><stop offset=".6" stopColor="#ffe4a3"/><stop offset="1" stopColor="#dca856"/></linearGradient>
            <linearGradient id={`${id}-tail`} x2="1" y2="1"><stop stopColor="#83dcc0"/><stop offset=".5" stopColor="#23957f"/><stop offset="1" stopColor="#135a52"/></linearGradient>
          </defs>
          <g stroke="#804f2d" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <g className={styles.tail} fill={`url(#${id}-tail)`} stroke="#b9e8bf">
              <path d="M71 96C32 105 14 63 22 29C43 32 59 59 71 96Z"/>
              <path d="M71 96C25 81 34 27 48 20C68 40 69 71 71 96Z"/>
              <path d="M72 99C26 112 9 88 12 67C38 65 61 77 72 99Z"/>
              <path d="M27 42Q35 73 62 91M48 33Q49 67 65 88" fill="none" strokeWidth="1"/>
            </g>
            <g className={styles.legs} fill="none" stroke="#f0b856" strokeWidth="5">
              <path className={styles.legA} d="M93 116L85 140 72 141M85 140L94 144"/>
              <path className={styles.legB} d="M117 115L125 137 141 137M125 137L119 142"/>
            </g>
            <path d="M60 85C65 70 84 65 106 67C108 41 121 33 138 38C158 41 163 60 156 77C149 94 145 119 120 125C89 134 54 116 60 85Z" fill={`url(#${id}-body)`}/>
            <path d="M123 39C114 27 119 18 127 24C125 7 139 7 141 25C149 14 158 21 150 38Z" fill="#da574c" stroke="#ffae7c"/>
            <path d="M151 73C165 78 157 93 148 86C141 79 145 75 151 73Z" fill="#d9514c" stroke="#ffae7c"/>
            <path d="M157 57L178 65 155 71Z" fill="#efb64d"/>
            <path d="M78 87Q97 74 120 88Q114 110 87 109Q96 102 95 97Q82 99 78 87Z" fill="#f4cc79" stroke="#b8833e" className={styles.wing}/>
            <path d="M111 76L120 80 126 75 132 80 139 74" fill="none" stroke="#d6a056"/>
            <circle cx="144" cy="54" r="5" fill="#203b32" stroke="none"/><circle cx="145" cy="52" r="1.7" fill="#fff" stroke="none"/>
            <path d="M137 44L148 45" stroke="#765332" fill="none"/>
          </g>
        </svg>
      </div>
      <TileFace className={styles.tile} src={tileImage(card)} alt={cardName(card)} draggable={false}/>
    </div>
    <div className={styles.dust}>{[0,1,2,3,4].map(i=><i key={i} style={{'--i':i} as CSSProperties}/>)}</div>
    {mode === 'escape' && <span className={styles.empty}>鸡跑了</span>}
    <strong className={styles.title}>{mode === 'charge' ? '冲锋鸡' : '责任鸡'}</strong>
  </div>;
}
