import { useId, type CSSProperties } from 'react';
import chimeBell from '../assets/bell-chime-v1.png';
import reformBell from '../assets/bell-reform-v1.png';
import styles from './BellHuEffect.module.css';

// Shared fracture boundaries: the original artwork breaks apart and fits back exactly.
const PIECES = [
  '0,0 37,0 35,31 23,38 0,33', '37,0 68,0 72,35 54,30 35,31', '68,0 100,0 100,34 86,42 72,35',
  '0,33 23,38 35,31 41,56 29,68 0,64', '35,31 54,30 72,35 65,58 75,70 51,66 41,56', '72,35 86,42 100,34 100,67 75,70 65,58',
  '0,64 29,68 41,56 51,66 39,100 0,100', '51,66 75,70 69,100 39,100', '75,70 100,67 100,100 69,100',
];
export default function BellHuEffect({ source = false, steal = false, direction = [1, 0] }: {
  source?: boolean; steal?: boolean; direction?: readonly [number, number];
}) {
  const id = useId().replace(/:/g, '');
  const mode = steal ? source ? 'shatter' : 'capture' : 'chime';
  const artwork = steal ? reformBell : chimeBell;
  return <div className={`${styles.scene} ${styles[mode]}`} data-pattern={steal ? 'sha_bao_hu' : 'bao_ting_hu'} data-bell-role={mode}
    data-bell-design={steal ? 'broken-jade-reformed' : 'jade-chime'}
    style={{ '--dx': `${direction[0] * 135}px`, '--dy': `${direction[1] * 95}px` } as CSSProperties}>
    <div className={styles.aura} />
    <svg className={styles.ornaments} viewBox="0 0 260 192" aria-hidden="true">
      <defs><linearGradient id={`${id}gold`}><stop stopColor="#c49e59" stopOpacity="0"/><stop offset=".45" stopColor="#fff2bd"/><stop offset=".75" stopColor="#d8b674"/><stop offset="1" stopColor="#c49e59" stopOpacity="0"/></linearGradient></defs>
      <g className={styles.rings} fill="none" stroke={`url(#${id}gold)`} strokeWidth="1">
        {[0, 1, 2].map(i => <ellipse key={i} cx="130" cy="132" rx="83" ry="22" style={{ '--i': i } as CSSProperties}/>)}
      </g>
      {steal && <path className={styles.stream} d="M20 40C230 10 35 160 235 119" fill="none" stroke={`url(#${id}gold)`} strokeWidth="1.3"/>}
      <g className={styles.stars} fill="#fff0b8">
        {[[59, 53], [199, 87], [79, 139], [184, 23]].map(([x, y], i) => <path key={i} d="M0-5Q1-1 5 0Q1 1 0 5Q-1 1-5 0Q-1-1 0-5Z" transform={`translate(${x} ${y})`} style={{ '--i': i } as CSSProperties}/>)}
      </g>
    </svg>
    <div className={styles.art}>
      <img className={styles.whole} src={artwork} alt="" draggable={false}/>
      {steal && <svg className={styles.fragments} viewBox="0 0 100 100" aria-hidden="true">
        <defs>{PIECES.map((points, i) => <clipPath id={`${id}piece${i}`} key={i}><polygon points={points}/></clipPath>)}</defs>
        {PIECES.map((_, i) => <g key={i} className={styles.fragment} style={{
          '--sx': `${((i % 3) - 1) * 34}px`, '--sy': `${(Math.floor(i / 3) - 1) * 28}px`,
          '--spin': `${(i % 2 ? -1 : 1) * (12 + i * 4)}deg`, '--i': i,
        } as CSSProperties}><g clipPath={`url(#${id}piece${i})`}><image href={artwork} width="100" height="100"/></g></g>)}
      </svg>}
    </div>
    {!source && <strong>{steal ? '杀报胡' : '报听胡'}</strong>}
  </div>;
}
