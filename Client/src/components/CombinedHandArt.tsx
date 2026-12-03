import { useId, type CSSProperties } from 'react';
import type { CombinedPattern } from './settlementEffects';
import styles from './CombinedHandArt.module.css';

/** Three bespoke jade ceremonies. Each motif is built as one composition. */
export default function CombinedHandArt({ pattern }: { pattern: CombinedPattern }) {
  const id = useId().replace(/:/g, '');
  const gates = pattern === 'qing_da_dui';
  const lantern = pattern === 'qing_dan_diao';
  const lotus = pattern === 'qing_qi_dui';
  const style = (i: number) => ({ '--n': i } as CSSProperties);
  return <svg viewBox="0 0 360 240" className={styles.scene} data-combined-art={lantern ? 'solitary-jade-lantern' : gates ? 'jade-palace' : lotus ? 'seven-paired-bloom' : 'jade-dragon-pearl'} aria-hidden="true">
    <defs>
      <linearGradient id={`${id}j`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#f0ffe5"/><stop offset=".25" stopColor="#80efc6"/><stop offset=".5" stopColor="#087d65"/><stop offset=".75" stopColor="#32bc92"/><stop offset="1" stopColor="#d1ffe0"/></linearGradient>
      <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fff9d9"/><stop offset=".4" stopColor="#f3ca73"/><stop offset=".7" stopColor="#99703b"/><stop offset="1" stopColor="#ffe8a0"/></linearGradient>
      <radialGradient id={`${id}p`} cx=".35" cy=".28"><stop stopColor="#fffde2"/><stop offset=".3" stopColor="#beffe4"/><stop offset=".7" stopColor="#32c49b"/><stop offset="1" stopColor="#075547"/></radialGradient>
      <radialGradient id={`${id}a`}><stop stopColor="#64e8af" stopOpacity=".4"/><stop offset="1" stopColor="#64e8af" stopOpacity="0"/></radialGradient>
    </defs>
    <ellipse cx="180" cy="119" rx="172" ry="116" fill={`url(#${id}a)`} className={styles.glow}/>
    <g fill="none" stroke={`url(#${id}g)`} className={styles.orbits}>
      <ellipse cx="180" cy="173" rx="149" ry="33"/><ellipse cx="180" cy="173" rx="135" ry="25" strokeDasharray="2 7"/>
    </g>
    {lantern ? <g stroke={`url(#${id}g)`} strokeLinejoin="round">
      <g className={styles.lanternRing} fill="none">
        <circle cx="180" cy="110" r="88" strokeWidth="2"/>
        <circle cx="180" cy="110" r="79" strokeDasharray="1 8"/>
        {[0,45,90,135,180,225,270,315].map(angle => <path key={angle} transform={`rotate(${angle} 180 110)`} d="M180 14L184 22 180 30 176 22Z" fill={`url(#${id}j)`}/>)}
      </g>
      <g className={styles.lantern}>
        <path d="M180 2V40M163 16H197" fill="none" strokeWidth="3"/>
        <path d="M130 63Q180 41 230 63L223 149Q180 179 137 149Z" fill={`url(#${id}j)`} strokeWidth="2"/>
        <path d="M145 65Q131 111 149 155M163 59Q151 115 168 164M197 59Q209 115 192 164M215 65Q229 111 211 155" fill="none" strokeWidth="2"/>
        <path d="M119 63L180 32 241 63 228 73Q180 55 132 73Z M136 148Q180 172 224 148L230 158Q180 187 130 158Z" fill={`url(#${id}g)`}/>
        <ellipse cx="180" cy="111" rx="25" ry="38" fill={`url(#${id}p)`} stroke="#e7ffdf"/>
        <path d="M180 174V214M168 179V204M192 179V204" fill="none" strokeWidth="2"/>
        <path d="M180 205L188 218 180 229 172 218Z" fill={`url(#${id}j)`}/>
      </g>
    </g> : gates ? <g stroke={`url(#${id}g)`} strokeLinejoin="round">
      {[0,1,2,3].map(i => <g key={i} transform={`translate(${66+i*76} ${i===0 || i===3 ? 26 : 0})`}>
        <g className={styles.pillar} style={style(i)}>
          <path d="M-23 164V82L0 65 23 82V164L0 179Z" fill={`url(#${id}j)`}/>
          {[-12,0,12].map(x=><path key={x} d={`M${x-4} 151V91L${x} 87 ${x+4} 91V151Z`} fill="#063e35"/>)}
          <path d="M-29 82Q-8 75 0 57Q8 75 29 82L21 89H-21Z M-29 166H29L34 175H-34Z" fill={`url(#${id}g)`}/>
          <path d="M0 103L6 113 0 123-6 113Z" fill="#d6ffdf"/>
        </g>
      </g>)}
      <g className={styles.crown} fill={`url(#${id}j)`}>
        <path d="M54 66Q133 52 180 18Q227 52 306 66L291 77H69Z"/>
        <path d="M87 52Q146 35 180 6Q214 35 273 52L258 59Q180 43 102 59Z" fill={`url(#${id}g)`}/>
        <path d="M155 73L180 54 205 73 180 99Z"/><path d="M169 74L180 64 191 74 180 86Z" fill="#ecffdc"/>
      </g>
      <path className={styles.foundation} d="M39 209H321M54 199H306M76 187H284" strokeWidth="4"/>
    </g> : lotus ? <g transform="translate(180 118)">
      {Array.from({length:7},(_,i)=><g key={i} transform={`rotate(${i*360/7})`}>
        <g className={styles.petals} style={style(i)} stroke={`url(#${id}g)`}>
          {[-1,1].map(side=><g key={side} transform={`scale(${side} 1)`}>
            <path d="M0 12C-49-6-76-55-35-100C-11-84 7-35 0 12Z" fill={`url(#${id}j)`}/>
            <path d="M0 10Q-39-38-35-88M-23-43L-48-56M-16-28L-37-32" fill="none" strokeWidth="1"/>
          </g>)}
          <path d="M0-97L4-106 0-114-4-106Z" fill="#fff0bb"/>
        </g>
      </g>)}
      <g className={styles.pearl}><circle r="29" fill={`url(#${id}g)`}/><circle r="24" fill={`url(#${id}p)`}/><path d="M0-15L6-5 15 0 6 5 0 15-6 5-15 0-6-5Z" fill="#edffe9"/></g>
    </g> : <g>
      <g className={styles.dragon} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M116 197C38 177 43 75 111 41C194-3 286 42 287 115C289 178 220 205 177 177C137 151 147 102 185 92" stroke={`url(#${id}g)`} strokeWidth="27"/>
        <path d="M116 197C38 177 43 75 111 41C194-3 286 42 287 115C289 178 220 205 177 177C137 151 147 102 185 92" stroke={`url(#${id}j)`} strokeWidth="19"/>
        <path d="M116 197C38 177 43 75 111 41C194-3 286 42 287 115C289 178 220 205 177 177C137 151 147 102 185 92" stroke="#fff1b0" strokeWidth="14" strokeDasharray="1 9" className={styles.scales}/>
        <path d="M115 197L85 223 89 201 64 199 91 184M84 69L60 53 84 55M129 32L119 13 142 28M202 31L218 13 218 38M274 78L299 63 288 95M268 161L289 185 261 175" fill={`url(#${id}g)`} stroke="#ffe5a3" strokeWidth="2"/>
        <path d="M169 97L167 73 185 79 196 62 208 82 228 89 217 111 192 120 175 111Z" fill={`url(#${id}j)`} stroke={`url(#${id}g)`} strokeWidth="3"/>
        <path d="M181 80L170 55 157 51M200 80L211 56 225 53M216 105Q258 93 245 132M201 119Q231 151 253 141" stroke="#ffe3a1" strokeWidth="2"/>
        <circle cx="203" cy="94" r="3" fill="#fffbe1" stroke="none"/>
      </g>
      <g className={styles.pearl}><circle cx="180" cy="141" r="21" fill={`url(#${id}p)`} stroke="#ffdfa0" strokeWidth="2"/><path d="M171 134Q174 126 183 129" fill="none" stroke="#fffce1" strokeWidth="3"/></g>
    </g>}
    <g fill="#fff2bd">{Array.from({length:24},(_,i)=><g key={i} transform={`translate(${180+Math.cos(i*Math.PI/12)*151} ${117+Math.sin(i*Math.PI/12)*101})`}><path className={styles.spark} style={style(i)} d="M0-4L1-1 4 0 1 1 0 4-1 1-4 0-1-1Z"/></g>)}</g>
  </svg>;
}
