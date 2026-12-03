import { useId, type CSSProperties } from 'react';
import styles from './TraditionalHandArt.module.css';

export default function TraditionalHandArt({ pattern }: { pattern: 'da_dui_zi' | 'qing_yi_se' | 'tian_hu' | 'di_hu' }) {
  const id = useId().replace(/:/g, '');
  const paint = (name: string) => `url(#${id}-${name})`;
  const ring = 'M160 27a68 68 0 1 0 0 136a68 68 0 1 0 0-136ZM160 64a31 31 0 1 1 0 62a31 31 0 1 1 0-62Z';
  const knot = 'M145 105L178 138Q190 150 181 157Q172 164 160 151L128 119Q118 109 124 102Q131 96 143 108L175 140Q188 152 195 142Q201 134 188 123L155 90Q146 80 139 87Q133 94 145 105ZM175 105L142 138Q130 150 139 157Q148 164 160 151L192 119Q202 109 196 102Q189 96 177 108L145 140Q132 152 125 142Q119 134 132 123L165 90Q174 80 181 87Q187 94 175 105Z';
  return <svg viewBox="0 0 320 210" className={styles.scene} aria-hidden="true" data-art={pattern === 'da_dui_zi' ? 'bronze-coins-knot' : pattern === 'qing_yi_se' ? 'crystal-jade-pendant' : pattern === 'di_hu' ? 'rivers-to-ocean' : 'vermilion-palace'}>
    <defs>
      <linearGradient id={`${id}-bronze`} x2=".8" y2="1"><stop stopColor="#eed19a"/><stop offset=".25" stopColor="#95703a"/><stop offset=".5" stopColor="#c8a363"/><stop offset=".72" stopColor="#4d5740"/><stop offset="1" stopColor="#aa7940"/></linearGradient>
      <linearGradient id={`${id}-jade`} x1=".1" y1="0" x2=".85" y2="1"><stop stopColor="#f3fffb" stopOpacity=".95"/><stop offset=".23" stopColor="#9bffe0" stopOpacity=".72"/><stop offset=".43" stopColor="#148b72" stopOpacity=".55"/><stop offset=".52" stopColor="#efffff" stopOpacity=".94"/><stop offset=".68" stopColor="#6de6c3" stopOpacity=".4"/><stop offset="1" stopColor="#b7fff0" stopOpacity=".88"/></linearGradient>
      <linearGradient id={`${id}-white`} x2="0" y2="1"><stop stopColor="#fffef3"/><stop offset=".55" stopColor="#e5ece8"/><stop offset="1" stopColor="#8caaa8"/></linearGradient>
      <linearGradient id={`${id}-red`} x2="1" y2=".8"><stop stopColor="#e86e53"/><stop offset=".5" stopColor="#a72d2b"/><stop offset="1" stopColor="#5b2029"/></linearGradient>
      <linearGradient id={`${id}-glint`}><stop stopColor="#fff" stopOpacity="0"/><stop offset=".5" stopColor="#fff" stopOpacity=".9"/><stop offset="1" stopColor="#fff" stopOpacity="0"/></linearGradient>
      <radialGradient id={`${id}-halo`}><stop stopColor={pattern === 'qing_yi_se' ? '#91ffdf' : '#f5cd82'} stopOpacity=".3"/><stop offset="1" stopColor="#c7fbe0" stopOpacity="0"/></radialGradient>
      <clipPath id={`${id}-ring`}><path d={ring} fillRule="evenodd"/></clipPath>
    </defs>
    <ellipse cx="160" cy="102" rx="146" ry="100" fill={paint('halo')}/>
    {pattern === 'da_dui_zi' && <>
      {[0, 1].map(i => <g key={i} transform={`translate(${i ? 193 : 126} ${i ? 79 : 67}) rotate(${i ? 14 : -14})`}>
        <g className={i ? styles.coinRight : styles.coinLeft}>
          <path d="M0-49a49 49 0 1 0 0 98a49 49 0 1 0 0-98ZM-12-12H12V12H-12Z" fillRule="evenodd" fill={paint('bronze')} stroke="#d7b77b" strokeWidth="2"/>
          <circle r="43" fill="none" stroke="#644d2b" strokeWidth="2"/><circle r="39" fill="none" stroke="#ead098" strokeWidth=".8"/>
          <rect x="-14" y="-14" width="28" height="28" fill="none" stroke="#564529" strokeWidth="3"/>
          {[0,90,180,270].map(angle => <path key={angle} transform={`rotate(${angle})`} d="M-7-33H7M-5-29H5M0-36V-21M-7-23H7M-5-30V-24M5-30V-24" stroke="#574a30" strokeWidth="1.8" fill="none"/>)}
          <path d="M-34-23Q-21-41-6-42M23 32L30 25" stroke="#fff0bb" strokeWidth="2" fill="none"/>
        </g>
      </g>)}
      <g className={styles.cord} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M123 64Q102 83 132 99L145 105M195 78Q213 93 186 104L175 105" stroke="#802020" strokeWidth="7"/>
        <path d="M123 64Q102 83 132 99L145 105M195 78Q213 93 186 104L175 105" stroke="#e74d3a" strokeWidth="4"/>
        <path d={knot} stroke="#721e24" strokeWidth="8"/><path d={knot} stroke="#cc342e" strokeWidth="5"/><path d={knot} stroke="#ff8c62" strokeWidth="1"/>
        {/* Short overpasses give the woven cords alternating depth at crossings. */}
        <path d="M145 113L156 124M165 132L176 143M163 109L153 119M144 138L135 147" stroke="#721e24" strokeWidth="8"/>
        <path d="M145 113L156 124M165 132L176 143M163 109L153 119M144 138L135 147" stroke="#ed5540" strokeWidth="4"/>
      </g>
      <g className={styles.tassels} strokeLinecap="round">
        {[148,172].map(x => <g key={x}><path d={`M${x} 155V173`} stroke="#e7543c" strokeWidth="4"/><rect x={x-5} y="170" width="10" height="7" rx="2" fill="#e4b564"/>{[-4,-2,0,2,4].map(dx=><path key={dx} d={`M${x+dx} 178L${x+dx*1.8} ${198-Math.abs(dx)}`} stroke={dx%4 ? '#f46549' : '#b52b2b'} strokeWidth="1.8"/>)}</g>)}
      </g>
    </>}
    {pattern === 'qing_yi_se' && <g className={styles.pendant}>
      <path d="M150 30Q148 11 160 10Q172 11 170 30" fill="none" stroke="#b9e8cf" strokeWidth="2"/>
      <path d={ring} fillRule="evenodd" fill={paint('jade')} stroke="#b4ffdf" strokeWidth="1.2"/>
      <g clipPath={paint('ring')} fill="none">
        <circle cx="160" cy="95" r="59" stroke="#d9fff4" strokeWidth="11" opacity=".13"/>
        <circle cx="160" cy="95" r="48" stroke="#aaffdf" strokeWidth="17" opacity=".12"/>
        <path d="M109 128A61 61 0 0 0 203 137M130 53A49 49 0 0 1 208 98" stroke="#efffff" strokeWidth="5" opacity=".35" className={styles.refraction}/>
        <path d="M98 101Q124 40 199 55M108 141Q188 156 215 77M105 113Q125 161 189 140" stroke="#cbfff3" strokeWidth="3" opacity=".45" className={styles.refraction}/>
        <path d="M105 57L153 154M187 32L226 127" stroke="#eafffc" strokeWidth="15" opacity=".14"/>
        <rect x="-70" y="20" width="50" height="160" fill={paint('glint')} stroke="none" className={styles.glint}/>
      </g>
      <circle cx="160" cy="95" r="65" fill="none" stroke="#e6fff7" strokeWidth="1" opacity=".7"/>
      <circle cx="160" cy="95" r="33" fill="none" stroke="#f1fffc" strokeWidth="2"/>
      <g fill="#d9fff3">{Array.from({length:20},(_,i)=>{
        const a=i*2.39996, r=73+(i%4)*6;
        return <circle key={i} cx={160+Math.cos(a)*r} cy={95+Math.sin(a)*r} r={i%3===0?1.4:.8} className={styles.jadeParticle} style={{'--delay':`${i*65}ms`} as CSSProperties}/>;
      })}</g>
      <g className={styles.jewelSparkles} fill="#fff9d9">{[[-54,-40],[50,-43],[-46,46],[51,43]].map(([x,y],i)=><path key={i} transform={`translate(${160+x} ${95+y})`} d="M0-6L1-1 6 0 1 1 0 6-1 1-6 0-1-1Z"/>)}</g>
      <path d="M111 59A61 61 0 0 1 174 35M197 137A55 55 0 0 1 149 150M140 76A28 28 0 0 1 179 75" fill="none" stroke="#fff" strokeWidth="2.8" strokeLinecap="round"/>
      <path d="M158 163V180M163 163V181" stroke="#9be4bf" strokeWidth="2"/><path d="M160 177L166 185 160 193 154 185Z" fill={paint('jade')} stroke="#dcffed"/>
    </g>}
    {pattern === 'di_hu' && <>
      <g className={styles.landscape} strokeLinejoin="round">
        <circle cx="232" cy="45" r="24" fill="#e9d99c" opacity=".7"/>
        <path d="M18 120L56 60 78 85 119 26 157 83 191 46 230 89 266 54 306 123Z" fill="#538c82" stroke="#b2d4b5"/>
        <path d="M16 135L65 90 99 116 139 58 186 123 223 81 302 141Z" fill="#245e59" stroke="#91c1aa"/>
        <path d="M119 26L108 70 122 58 139 77M191 46L179 77 192 70 204 85M139 58L125 100 140 88 155 109M266 54L254 86 267 78" fill="none" stroke="#e9e5bd" strokeWidth="1.8"/>
        <path d="M15 155Q70 130 118 148T207 145T305 156V188Q231 210 160 194T15 191Z" fill="#247e7b" stroke="#8ed6c8"/>
        <g className={styles.rivers} fill="none" stroke="#cbf9df" strokeWidth="3" strokeLinecap="round">
          <path pathLength="1" d="M80 91Q130 101 107 119T154 150Q166 166 154 185"/>
          <path pathLength="1" d="M197 80Q164 103 195 116T165 152Q149 167 154 185"/>
          <path pathLength="1" d="M50 125Q89 128 91 143T143 165L154 185M262 110Q229 125 244 138T173 169L154 185"/>
        </g>
        <g className={styles.waves} fill="none" stroke="#b1efdb" strokeWidth="1.2"><path d="M27 166Q60 154 90 166T154 166T218 166T292 166M24 178Q57 166 89 178T153 178T217 178T294 178M35 189Q67 177 99 189T163 189T227 189T286 189"/></g>
        <path d="M26 138L31 113M20 122L39 116M282 142V119M271 129L293 122" stroke="#d8c28d" strokeWidth="2"/>
      </g>
    </>}
    {pattern === 'tian_hu' && <>
      <g className={styles.heaven} fill="none" stroke="#ebd8a2"><circle cx="160" cy="82" r="70" opacity=".4"/><circle cx="160" cy="82" r="78" strokeDasharray="1 8" opacity=".6"/>{Array.from({length:16},(_,i)=><path key={i} transform={`rotate(${i*22.5} 160 82)`} d="M160 1V-5" opacity=".5"/>)}</g>
      {/* Each pavilion is centered at local x=60; place both wings equally around x=160. */}
      {[{offset:-88,y:79,s:.65},{offset:88,y:79,s:.65},{offset:0,y:12,s:1}].map(({offset,y,s},i)=><g key={i} transform={`translate(${160 + offset - 60 * s} ${y}) scale(${s})`}>
        <g className={styles.palace} style={{'--delay':`${offset === 0 ? 380 : 0}ms`} as CSSProperties}>
          <path d="M7 150H113V158H7ZM0 159H120V165H0" fill={paint('white')} stroke="#d6bd80"/>
          <path d="M19 81H101V149H19ZM33 41H87V85H33Z" fill={paint('red')} stroke="#efc785"/>
          {[25,44,76,95].map(x=><path key={x} d={`M${x} 89V148`} stroke="#efbd77" strokeWidth="3"/>)}
          <path d="M49 147V114Q60 100 71 114V147" fill="#3c3030" stroke="#f3cf8e" strokeWidth="2"/>
          {[36,84].map(x=><g key={x} stroke="#e5b16d" fill="#702726"><rect x={x-6} y="99" width="12" height="27"/><path d={`M${x} 99V126M${x-6} 108H${x+6}M${x-6} 118H${x+6}`}/></g>)}
          <path d="M37 55H83V74H37Z" fill="#672626" stroke="#efc785"/><path d="M44 57V73M54 57V73M65 57V73M76 57V73" stroke="#eec58b"/>
          <path d="M-6 77Q18 80 60 51Q102 80 126 77L117 90H3Z M14 35Q38 35 60 14Q82 35 106 35L97 47H23Z" fill={paint('white')} stroke="#f8e8b9" strokeWidth="1.5"/>
          <g fill="none" stroke="#9daeb0" strokeWidth=".8">{[-3,-2,-1,0,1,2,3].map(n=><path key={n} d={`M${60+n*9} ${55+Math.abs(n)*4}L${60+n*16} 86M${60+n*5} ${20+Math.abs(n)*3}L${60+n*10} 43`}/>)}</g>
          <path d="M2 90H118M22 47H98M60 14V5M55 9H65" stroke="#f4d48e" strokeWidth="2"/>
          <path d="M10 144H110M12 138V152M28 138V152M92 138V152M108 138V152" stroke="#f5ede0" strokeWidth="2"/>
          {[15,105].map(x=><g key={x}><path d={`M${x} 91V99M${x} 110V119`} stroke="#ebc984"/><rect x={x-4} y="98" width="8" height="13" rx="3" fill="#ef7850" stroke="#ffe2a3"/></g>)}
        </g>
      </g>)}
      <path d="M138 178H182L203 197H117Z" fill={paint('white')} stroke="#d6c89e"/><path d="M133 183H187M127 189H193M121 195H199" stroke="#869c9a"/>
      <g className={styles.clouds} fill="none" stroke="#fff4d4" strokeWidth="1.5" opacity=".65"><path d="M16 167H91Q110 165 100 155Q92 148 84 156Q74 134 57 150Q37 142 32 159H12M229 170H295Q317 160 300 153Q283 128 269 149Q250 140 247 158H223M37 184Q79 172 112 183M211 187Q244 175 284 184"/></g>
    </>}
  </svg>;
}
