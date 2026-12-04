import TileFace from './TileFace';
import { useId, type CSSProperties } from 'react';
import type { Card } from '@engine/types/card';
import { cardName } from '@engine/types/card';
import { tileImage } from '../utils/tileMap';
import styles from './ActionCeremony.module.css';

export type CeremonyKind = 'bao_ting' | 'chong_feng_ji' | 'responsibility_ji';
const TITLES = { bao_ting: '报听', chong_feng_ji: '冲锋鸡', responsibility_ji: '责任鸡' };

export default function ActionCeremony({ kind, card }: { kind: CeremonyKind; card: Card }) {
  const id = useId().replace(/:/g, '');
  return <div className={`${styles.ceremony} ${styles[kind]}`} data-motion={kind}>
    <div className={styles.art} aria-hidden="true">
      <span className={styles.glow} />
      <svg viewBox="0 0 240 150" className={styles.drawing}>
        <defs><linearGradient id={id} x2=".7" y2="1"><stop stopColor="var(--light)"/><stop offset=".5" stopColor="var(--accent)"/><stop offset="1" stopColor="var(--shadow)"/></linearGradient></defs>
        <g fill={`url(#${id})`} stroke="var(--light)" strokeWidth="1" strokeLinejoin="round" strokeLinecap="round">
          {kind === 'bao_ting' && <>
            <g className={styles.bell} data-art="jade-wind-bell">
              <path d="M120 12V31M107 17Q120 6 133 17" fill="none" strokeWidth="2"/>
              <path d="M92 82Q102 66 101 48Q101 29 120 29Q139 29 139 48Q138 66 148 82Z"/>
              <path d="M105 51Q120 60 135 51M106 61Q120 70 134 61M94 82Q120 96 147 82" fill="none"/>
              <circle cx="120" cy="88" r="5"/>
              <path d="M120 93V104L110 111 120 133 130 111 120 104M120 110V127" fill="none" strokeWidth="2"/>
            </g>
            <g className={styles.wind} fill="none"><path d="M76 38Q39 61 66 89M64 28Q17 60 48 103M162 41Q190 61 170 86M176 30Q218 60 192 105"/><path d="M31 115Q74 98 101 118M139 119Q174 99 208 112"/></g>
          </>}
          {kind === 'chong_feng_ji' && <>
            <g className={styles.flag} data-art="golden-vanguard"><path d="M168 130V22" fill="none" strokeWidth="3"/><path d="M168 26Q189 14 218 31L207 46 216 64Q187 45 168 57Z"/><path d="M174 32Q187 28 202 34M174 44Q187 40 199 46" fill="none"/></g>
            <g className={styles.feathers}>{[0,1,2,3,4].map(i=><path key={i} transform={`rotate(${i*17-35} 112 106)`} d="M112 106Q41 106 34 30Q88 33 112 106ZM106 96L45 42"/>)}</g>
            <g className={styles.rooster}>
              <path d="M72 100Q91 88 106 62Q119 44 141 53L147 64 165 69 146 77Q151 101 126 114Q102 127 72 100Z"/>
              <path d="M125 54L124 38Q129 28 135 42Q141 29 145 43Q155 37 151 56M125 114L119 135M119 129L106 135M139 111L145 129 158 129" fill="none" strokeWidth="3"/>
              <path d="M92 93Q114 70 132 83Q122 103 99 106M101 94L125 85" fill="none"/>
              <circle cx="139" cy="62" r="2" fill="#12352c" stroke="none"/>
            </g>
          </>}
          {kind === 'responsibility_ji' && <>
            <g className={styles.contract} data-art="vermilion-contract"><path d="M43 38L105 31 99 55 109 69 98 82 104 107 43 113ZM134 32L199 40V114L132 107 140 84 130 69 143 51Z"/><path d="M52 48L88 44M52 59L84 55M52 92L89 88M150 46L187 51M151 58L187 63M149 92L187 99" fill="none"/><path d="M43 36V115M199 38V116" strokeWidth="4"/></g>
            <path className={styles.ribbon} d="M49 120C86 148 179 138 181 100" fill="none" strokeWidth="2"/>
            <g className={styles.stamp}><path d="M154 91L186 86 191 116 159 121Z"/><path d="M162 98L180 95 183 111 165 114ZM168 99L172 111M164 105L181 102" fill="none" stroke="#762f27" strokeWidth="2"/></g>
          </>}
        </g>
      </svg>
      <TileFace className={styles.tile} src={tileImage(card)} alt={cardName(card)} draggable={false}/>
      <div className={styles.sparks}>{Array.from({length:14},(_,i)=><i key={i} style={{'--i':i,'--x':`${15+i*37%72}%`,'--y':`${20+i*23%65}%`} as CSSProperties}/>)}</div>
    </div>
    <strong className={styles.title}>{TITLES[kind]}</strong>
  </div>;
}
