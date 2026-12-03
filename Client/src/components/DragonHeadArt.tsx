import { useId, type CSSProperties } from 'react';
import styles from './DragonHeadArt.module.css';

export default function DragonHeadArt({ tone }: { tone: 'gold' | 'earth' | 'jade' }) {
  const id = useId().replace(/:/g, '');
  const jade = tone === 'jade';
  const silhouette = 'M160 47L181 61 207 54 221 80 215 106 228 124 207 145 200 171 179 185 160 202 141 185 120 171 113 145 92 124 105 106 99 80 113 54 139 61Z';
  return <svg viewBox="0 0 320 225" className={`${styles.scene} ${styles[tone]}`} data-art="dragon-head" data-tone={tone} aria-hidden="true">
    <defs>
      <linearGradient id={`${id}body`} x1=".15" y1="0" x2=".8" y2="1">
        {jade ? <><stop stopColor="#f2ffff" stopOpacity=".94"/><stop offset=".19" stopColor="#b0ffe5" stopOpacity=".72"/><stop offset=".38" stopColor="#138c78" stopOpacity=".65"/><stop offset=".48" stopColor="#defff7" stopOpacity=".88"/><stop offset=".55" stopColor="#62eaca" stopOpacity=".38"/><stop offset=".76" stopColor="#b7fff0" stopOpacity=".78"/><stop offset="1" stopColor="#087f68" stopOpacity=".8"/></>
          : <><stop stopColor="var(--pale)"/><stop offset=".22" stopColor="var(--mid)"/><stop offset=".45" stopColor="var(--dark)"/><stop offset=".62" stopColor="var(--mid)"/><stop offset=".8" stopColor="var(--pale)"/><stop offset="1" stopColor="var(--dark)"/></>}
      </linearGradient>
      <linearGradient id={`${id}horn`} x2=".6" y2="1"><stop stopColor="var(--pale)"/>{jade ? <><stop offset=".35" stopColor="var(--mid)" stopOpacity=".42"/><stop offset=".56" stopColor="#eefffc" stopOpacity=".9"/></> : <stop offset=".5" stopColor="var(--mid)"/>}<stop offset="1" stopColor="var(--dark)" stopOpacity={jade ? '.7' : '1'}/></linearGradient>
      {jade && <>
        <radialGradient id={`${id}transmission`} cx=".38" cy=".68" r=".65"><stop stopColor="#f3fffc" stopOpacity=".85"/><stop offset=".28" stopColor="#91ffe2" stopOpacity=".5"/><stop offset="1" stopColor="#23ba98" stopOpacity="0"/></radialGradient>
        <linearGradient id={`${id}facet`} x1="0" y1="1" x2="1" y2="0"><stop stopColor="#36c9b0" stopOpacity=".05"/><stop offset=".48" stopColor="#b9fff1" stopOpacity=".2"/><stop offset=".51" stopColor="#fff" stopOpacity=".85"/><stop offset="1" stopColor="#b2eaff" stopOpacity=".08"/></linearGradient>
      </>}
      <linearGradient id={`${id}shine`}><stop stopColor="white" stopOpacity="0"/><stop offset=".5" stopColor="white" stopOpacity=".85"/><stop offset="1" stopColor="white" stopOpacity="0"/></linearGradient>
      <radialGradient id={`${id}halo`}><stop stopColor="var(--mid)" stopOpacity=".5"/><stop offset="1" stopColor="var(--mid)" stopOpacity="0"/></radialGradient>
      <clipPath id={`${id}clip`}><path d={silhouette}/></clipPath>
    </defs>
    <ellipse cx="160" cy="120" rx="146" ry="102" fill={`url(#${id}halo)`} className={styles.halo}/>
    {tone === 'jade' && <g className={styles.crown} fill="none" stroke="var(--pale)"><ellipse cx="160" cy="116" rx="122" ry="92"/><ellipse cx="160" cy="116" rx="136" ry="103" strokeDasharray="1 9"/>{Array.from({length:12},(_,i)=><path key={i} transform={`rotate(${i*30} 160 116)`} d="M160 9L164 16 160 24 156 16Z" fill="var(--mid)"/>)}</g>}
    <g className={styles.head} strokeLinejoin="round" strokeLinecap="round">
      {[-1,1].map(side=><g key={side} transform={`translate(160 0) scale(${side} 1)`} fill={`url(#${id}horn)`} stroke="var(--pale)" strokeWidth="1.2">
        <path d="M35 76Q39 46 66 15L61 44 85 24 69 55 48 86Z"/>
        <path d="M49 83L93 63 81 91 110 88 87 114 112 126 85 137 94 158 61 151 59 172 35 158Z"/>
        <path d="M55 94L76 83M65 109L89 103M66 129L90 127" fill="none" stroke="var(--dark)"/>
      </g>)}
      <path d={silhouette} fill={`url(#${id}body)`} stroke="var(--pale)" strokeWidth="2"/>
      {jade && <g clipPath={`url(#${id}clip)`}>
        <ellipse cx="156" cy="129" rx="72" ry="84" fill={`url(#${id}transmission)`} className={styles.transmission}/>
        <g fill={`url(#${id}facet)`}>
          <path d="M113 54L160 47 126 103 99 80Z M160 47L207 54 194 103 160 88Z M99 80L126 103 113 145 92 124Z M194 103L221 80 228 124 207 145Z M113 145L160 130 141 185 120 171Z M160 130L207 145 200 171 179 185Z M141 185L160 160 179 185 160 202Z"/>
        </g>
        <g className={styles.caustics} fill="none" stroke="#caffef" strokeWidth="1.1">
          <path d="M105 88Q143 70 183 85T224 100M101 142Q138 114 181 132T216 139M123 175Q158 151 195 173"/>
        </g>
      </g>}
      <g fill="var(--pale)" opacity={tone === 'jade' ? '.48' : '.18'}>
        <path d="M160 47L139 61 126 103 160 88Z M160 88L194 103 181 61Z M105 106L126 103 135 141 113 145Z M185 141L207 145 215 106 194 103Z M141 185L160 160 179 185 160 202Z"/>
      </g>
      <g stroke="var(--dark)" strokeWidth="2">
        <path d="M111 91L133 94 148 111 123 106Z M209 91L187 94 172 111 197 106Z" fill="var(--pale)"/>
        <path d="M117 111Q132 108 143 120L123 127Z M203 111Q188 108 177 120L197 127Z" fill="var(--dark)"/>
        <path d="M126 116L134 117 132 123Z M194 116L186 117 188 123Z" fill="#fffbe2" stroke="none" className={styles.eyes}/>
        <path d="M144 103L160 87 176 103 171 130 185 142 179 162H141L135 142 149 130Z" fill={`url(#${id}horn)`}/>
        <path d="M139 151Q160 166 181 151L175 178Q160 190 145 178Z" fill="var(--dark)"/>
        <path d="M144 157L149 173 154 163M176 157L171 173 166 163" fill="var(--pale)" stroke="var(--pale)"/>
        <path d="M143 139Q150 132 153 142M177 139Q170 132 167 142" fill="none"/>
      </g>
      <g fill="none" stroke="var(--pale)" strokeWidth="2" className={styles.whiskers}>
        <path d="M138 146C107 133 77 145 57 128C36 109 55 101 65 111M182 146C213 133 243 145 263 128C284 109 265 101 255 111M146 180Q135 204 116 205M174 180Q185 204 204 205"/>
      </g>
      <path d="M160 58L169 72 160 84 151 72Z" fill="var(--pale)" stroke="var(--mid)"/>
      {jade && <g fill="none" strokeLinecap="round">
        <path d="M113 56L102 80 108 101M162 49L180 63 205 57M219 115L225 124 205 144M122 171L141 183 160 199" stroke="#f4ffff" strokeWidth="2.3" className={styles.crystalEdge}/>
        <path d="M116 61L107 80 112 97M216 119L219 125 202 141M145 180L160 193" stroke="#73e3ff" strokeWidth=".8" opacity=".8"/>
        <path d="M158 94L148 105 153 128M140 143L148 147 171 147M156 69L160 62 164 70" stroke="#fff" strokeWidth="1.5" opacity=".85"/>
      </g>}
      <g clipPath={`url(#${id}clip)`}><rect x="-100" y="35" width="65" height="180" fill={`url(#${id}shine)`} className={styles.sheen}/></g>
    </g>
    <g fill="var(--pale)" className={styles.sparkles}>{Array.from({length:tone==='jade'?24:14},(_,i)=><g key={i} transform={`translate(${49+(i*47)%230} ${18+(i*31)%181})`}><path d="M0-5L1-1 5 0 1 1 0 5-1 1-5 0-1-1Z" style={{'--i':i} as CSSProperties}/></g>)}</g>
  </svg>;
}

export function PinkLotusArt() {
  const id = useId().replace(/:/g, '');
  return <svg viewBox="0 0 320 220" className={`${styles.scene} ${styles.pink}`} data-art="single-pink-lotus" aria-hidden="true">
    <defs><linearGradient id={`${id}petal`} x2=".2" y2="1"><stop stopColor="#fff2f3"/><stop offset=".35" stopColor="#f5a8c0"/><stop offset=".7" stopColor="#db5f91"/><stop offset="1" stopColor="#8e355c"/></linearGradient></defs>
    <g fill="none" stroke="#edbad066" className={styles.water}><ellipse cx="160" cy="178" rx="111" ry="15"/><ellipse cx="160" cy="181" rx="135" ry="23"/></g>
    <path d="M160 171Q99 139 56 166Q97 195 160 179Q217 195 264 166Q212 139 160 171Z" fill="#408876" stroke="#a4cbaa"/>
    <g fill={`url(#${id}petal)`} stroke="#ffd5e1" strokeWidth="1.2">
      {[-75,-50,-25,0,25,50,75].map((angle,i)=><g key={angle} transform={`rotate(${angle} 160 172)`}><path className={styles.petal} style={{'--i':i} as CSSProperties} d="M160 172C98 139 116 69 160 22C204 69 222 139 160 172Z"/></g>)}
      {[-57,-28,0,28,57].map((angle,i)=><g key={angle} transform={`rotate(${angle} 160 173)`}><path className={styles.petal} style={{'--i':i+4} as CSSProperties} d="M160 173C116 151 132 100 160 69C188 100 204 151 160 173Z"/></g>)}
    </g>
    <ellipse cx="160" cy="166" rx="20" ry="7" fill="#f6d996"/>
    {[0,1,2,3,4,5,6].map(i=><circle key={i} cx={148+i*4} cy={165-(i%2)*3} r="1.5" fill="#fff3c9"/>)}
  </svg>;
}
