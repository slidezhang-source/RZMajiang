import { useId } from 'react';
import styles from './KongDuelArt.module.css';

export type KongDuelKind = 'gang_shang_pao' | 'qiang_gang';

/** 中央留给实际胡牌张，两侧花瓣与叶脉沿用杠上花的工笔设色。 */
export default function KongDuelArt({ kind }: { kind: KongDuelKind }) {
  const id = useId();
  const rob = kind === 'qiang_gang';
  const petal = `url(#${id}-petal)`;
  const leaf = `url(#${id}-jade)`;
  const lacquer = `url(#${id}-lacquer)`;
  return <svg viewBox="0 0 220 144" className={styles.art}
    data-art={rob ? 'jade-blade-orchid' : 'ember-chrysanthemum'} aria-hidden="true">
    <defs>
      <linearGradient id={`${id}-petal`} x1="0" y1="1" x2=".35" y2="0">
        <stop stopColor={rob ? '#77637f' : '#8b3c43'}/>
        <stop offset=".52" stopColor={rob ? '#c2a5cb' : '#df7653'}/>
        <stop offset="1" stopColor={rob ? '#ffeedb' : '#ffe4a2'}/>
      </linearGradient>
      <linearGradient id={`${id}-lacquer`}>
        <stop stopColor="#742f3b"/><stop offset=".38" stopColor="#e38564"/><stop offset=".67" stopColor="#c35246"/><stop offset="1" stopColor="#873f44"/>
      </linearGradient>
      <linearGradient id={`${id}-jade`} x2=".9" y2=".25">
        <stop stopColor="#2c6757"/><stop offset=".62" stopColor="#79ae8b"/><stop offset="1" stopColor="#dbdda0"/>
      </linearGradient>
    </defs>
    {[-1, 1].map(sign => <g key={sign} transform={`translate(110 78) scale(${sign} 1)`}>
      <path d="M3 19Q49 31 91-24Q71 12 39 21Q67 18 78 3Q67 30 19 26Z"
        fill={leaf} stroke="#c1ca99" strokeWidth=".8"/>
      <path d="M9 23Q49 29 81-9" stroke="#e8d397" strokeWidth=".9" fill="none"/>
    </g>)}
    {rob ? <>
      <g transform="translate(77 79) rotate(-39)">
        {[-71,-32,6,46,88].map(angle => <g key={angle} transform={`rotate(${angle})`}>
          <path d="M0 5C-9-3-15-27-5-44Q10-34 7-14Q6-4 0 5Z"
            fill={petal} stroke="#ead8bd" strokeWidth="1"/>
          <path d="M0 1Q-4-16-4-35" stroke="#ab8399" fill="none"/>
        </g>)}
      </g>
      <g className={styles.blade}>
        <path d="M122 82L179 17L175 37L132 91Z" fill={leaf} stroke="#eed59c" strokeWidth="1.5"/>
        <path d="M128 84L175 26" fill="none" stroke="#f6ebbf"/>
        <path d="M117 79Q128 80 137 93L132 96L122 87L117 85Z" fill="#d9b975"/>
        <path d="M124 88L111 104" stroke="#ac8353" strokeWidth="6"/>
        <path d="M118 92L122 95M115 96L119 99M111 100L115 103" stroke="#ffe7aa" strokeWidth="1.3"/>
      </g>
    </> : <g transform="translate(110 78)">
      {Array.from({length: 19}, (_, i) => <g key={i} transform={`rotate(${i * 360 / 19})`}>
        <path d="M0 6C-10-7-13-30-5-48Q-1-55 2-64Q9-49 8-34C9-17 4-5 0 6Z"
          fill={petal} stroke="#f0bc83" strokeWidth=".9"/>
        <path d="M0-5Q-3-23 1-49" fill="none" stroke="#b4654d" strokeWidth=".9"/>
        {i % 2 === 0 && <circle cy="-69" r="1.3" fill="#f6cc83"/>}
      </g>)}
      {Array.from({length: 13}, (_, i) => <path key={i} transform={`rotate(${i * 360 / 13 + 8})`}
        d="M0 3Q-14-10-4-30Q1-36 2-42Q13-19 0 3Z" fill={petal} stroke="#ffe2a3" strokeWidth=".9"/>)}
      {[-1, 1].map(side => <g key={side} transform={`translate(${side * 40} 4) rotate(${side * -27})`}>
        <path d="M0-15Q-4-26 4-30" fill="none" stroke="#eac78e" strokeWidth="1.3"/>
        <rect x="-6" y="-16" width="12" height="32" rx="2" fill={lacquer} stroke="#d8ac76" strokeWidth=".9"/>
        <path d="M-6-12H6M-6 12H6" stroke="#f2cb89" strokeWidth="2"/>
        <path d="M0-4L3 0L0 4L-3 0Z" fill="#eed09c"/>
      </g>)}
    </g>}
  </svg>;
}
