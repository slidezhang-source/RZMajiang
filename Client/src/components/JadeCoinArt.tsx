import { useId, type CSSProperties } from 'react';
import styles from './JadeCoinArt.module.css';

/** Twin jade coins: the pendant body itself carries the coin's square aperture. */
export default function JadeCoinArt() {
  const id = useId().replace(/:/g, '');
  const coin = 'M0-57a57 57 0 1 0 0 114a57 57 0 1 0 0-114ZM-15-15H15V15H-15Z';
  const knot = 'M162 132L190 160Q201 171 192 178Q184 184 173 172L151 150Q140 139 147 132Q154 125 165 137L187 159Q199 171 205 162Q210 155 199 144L176 122Q168 113 161 120Q155 126 162 132M198 132L170 160Q159 171 168 178Q176 184 187 172L209 150Q220 139 213 132Q206 125 195 137L173 159Q161 171 155 162Q150 155 161 144L184 122Q192 113 199 120Q205 126 198 132';
  return <svg viewBox="0 0 360 240" className={styles.scene} data-combined-art="twin-jade-coins" aria-hidden="true">
    <defs>
      <linearGradient id={`${id}jade`} x1=".1" y1="0" x2=".9" y2="1"><stop stopColor="#f0fff8"/><stop offset=".23" stopColor="#9cf3d3" stopOpacity=".8"/><stop offset=".43" stopColor="#127761" stopOpacity=".75"/><stop offset=".53" stopColor="#dbfff4" stopOpacity=".95"/><stop offset=".72" stopColor="#62d8b2" stopOpacity=".5"/><stop offset="1" stopColor="#c4ffe9"/></linearGradient>
      <linearGradient id={`${id}gold`} x2=".6" y2="1"><stop stopColor="#fff1bc"/><stop offset=".5" stopColor="#ba9957"/><stop offset="1" stopColor="#f5d99a"/></linearGradient>
      <linearGradient id={`${id}shine`}><stop stopColor="#fff" stopOpacity="0"/><stop offset=".5" stopColor="#f3ffff" stopOpacity=".85"/><stop offset="1" stopColor="#fff" stopOpacity="0"/></linearGradient>
      <radialGradient id={`${id}glow`}><stop stopColor="#90eec7" stopOpacity=".3"/><stop offset="1" stopColor="#4cceab" stopOpacity="0"/></radialGradient>
      <clipPath id={`${id}clip`}><path d={coin} fillRule="evenodd" clipRule="evenodd"/></clipPath>
    </defs>
    <ellipse cx="180" cy="112" rx="154" ry="102" fill={`url(#${id}glow)`}/>
    {[{x:143,y:82,angle:-14,side:-1},{x:214,y:98,angle:14,side:1}].map(({x,y,angle,side})=><g key={side} transform={`translate(${x} ${y}) rotate(${angle})`}>
      <g className={styles.coin} style={{'--side':side} as CSSProperties}>
        <path d={coin} fill={`url(#${id}jade)`} fillRule="evenodd" stroke="#c2ffea" strokeWidth="1.5"/>
        <circle r="53" fill="none" stroke={`url(#${id}gold)`} strokeWidth="1.2"/>
        <circle r="48" fill="none" stroke="#e2fff5" strokeWidth="1" opacity=".6"/>
        <rect x="-17" y="-17" width="34" height="34" rx="2" fill="none" stroke={`url(#${id}gold)`} strokeWidth="1.4"/>
        {[0,90,180,270].map(a=><g key={a} transform={`rotate(${a})`} fill="none" stroke="#d6ffe9" strokeWidth="1.2"><path d="M-12-33Q-5-43 0-34Q5-25 12-35M-9-29Q-3-35 0-29Q4-23 9-30"/><path d="M-5-42H5" stroke={`url(#${id}gold)`}/></g>)}
        <g clipPath={`url(#${id}clip)`} fill="none"><path d="M-47 12Q-8 40 42 13M-45-18Q-3-43 39-17" stroke="#d8fff1" strokeWidth="7" opacity=".2"/><rect x="-100" y="-60" width="42" height="120" fill={`url(#${id}shine)`} className={styles.sheen}/></g>
        <path d="M-42-29A51 51 0 0 1 14-49M40 31A50 50 0 0 1 17 47M-13-12H10" fill="none" stroke="#f7fffc" strokeWidth="2.4" strokeLinecap="round"/>
      </g>
    </g>)}
    <g className={styles.cord} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M142 76Q117 98 146 117L165 137M213 92Q240 115 213 130L195 137" stroke="#641c30" strokeWidth="7"/>
      <path d="M142 76Q117 98 146 117L165 137M213 92Q240 115 213 130L195 137" stroke="#e45a46" strokeWidth="4"/>
      <path d={knot} stroke="#661b2b" strokeWidth="7"/><path d={knot} stroke="#c83e38" strokeWidth="4.5"/><path d={knot} stroke="#ffaf7e" strokeWidth=".8"/>
      <path d="M162 137L174 149M185 158L195 168M192 135L181 146" stroke="#641c30" strokeWidth="7"/><path d="M162 137L174 149M185 158L195 168M192 135L181 146" stroke="#ee6950" strokeWidth="4"/>
    </g>
    <g className={styles.pendants}>
      {[168,192].map(x=><g key={x}><path d={`M${x} 178V201`} stroke="#d95442" strokeWidth="3"/><rect x={x-4} y="197" width="8" height="6" rx="2" fill={`url(#${id}gold)`}/><path d={`M${x} 203L${x+6} 214 ${x} 225 ${x-6} 214Z`} fill={`url(#${id}jade)`} stroke="#defdec"/>{[-3,0,3].map(d=><path key={d} d={`M${x+d} 223L${x+d*1.5} 234`} stroke="#da594a" strokeWidth="1"/>)}</g>)}
    </g>
    <g fill="#e8fff3">{Array.from({length:18},(_,i)=><g key={i} transform={`translate(${55+(i*53)%245} ${26+(i*37)%158})`}><path className={styles.spark} style={{'--i':i} as CSSProperties} d="M0-3L1-1 3 0 1 1 0 3-1 1-3 0-1-1Z"/></g>)}</g>
  </svg>;
}
