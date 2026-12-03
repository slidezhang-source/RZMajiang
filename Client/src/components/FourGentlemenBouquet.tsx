import { useId, type CSSProperties } from 'react';
import styles from './PeonyBouquet.module.css';

const blooms = [
  {kind:'plum',x:83,y:43,color:'rose',size:.86},
  {kind:'orchid',x:139,y:43,color:'violet',size:.9},
  {kind:'chrysanthemum',x:195,y:47,color:'ivory',size:.85},
  {kind:'orchid',x:55,y:91,color:'ivory',size:.89},
  {kind:'chrysanthemum',x:113,y:94,color:'gold',size:1.06},
  {kind:'plum',x:164,y:89,color:'coral',size:.98},
  {kind:'orchid',x:224,y:97,color:'rose',size:.95},
  {kind:'plum',x:75,y:141,color:'ivory',size:.9},
  {kind:'orchid',x:143,y:146,color:'gold',size:.95},
  {kind:'chrysanthemum',x:206,y:151,color:'coral',size:1},
  {kind:'chrysanthemum',x:110,y:179,color:'violet',size:.7},
  {kind:'plum',x:168,y:185,color:'rose',size:.73},
] as const;
const palettes = {
  rose:['#ffe0eb','#de658e','#9c315e'], ivory:['#fffef0','#e4e2ca','#8dafa0'],
  violet:['#f5e6ff','#bda1dc','#70618e'], gold:['#fff5bc','#e1b252','#a47934'],
  coral:['#ffe9cf','#e99477','#aa5260'],
};

export default function FourGentlemenBouquet() {
  const id=useId().replace(/:/g,'');
  return <svg viewBox="0 0 300 210" className={styles.bouquet} data-art="plum-orchid-bamboo-chrysanthemum" aria-hidden="true">
    <defs>
      {Object.entries(palettes).map(([name,[light,mid,dark]])=><linearGradient key={name} id={`${id}-${name}`} x2="0" y2="1"><stop stopColor={light}/><stop offset=".55" stopColor={mid}/><stop offset="1" stopColor={dark}/></linearGradient>)}
      <linearGradient id={`${id}-green`} x2="1" y2=".7"><stop stopColor="#b1cd87"/><stop offset=".45" stopColor="#559774"/><stop offset="1" stopColor="#235448"/></linearGradient>
    </defs>
    <g className={styles.foliage} fill="none" strokeLinecap="round">
      <path d="M146 192Q94 162 60 100L40 57M61 101L88 52M59 94L29 81M147 191Q196 157 208 102M147 191Q112 146 146 68" stroke="#7c8360" strokeWidth="2.5"/>
      <path d="M145 190Q67 177 24 123M152 190Q234 178 271 124" stroke="#609278" strokeWidth="2"/>
      <path d="M145 187Q119 125 109 89Q141 128 147 181M144 188Q72 157 66 131Q115 146 144 188M151 188Q186 144 187 126Q160 150 151 188" fill="#376f57" stroke="#8cb98a" strokeWidth=".8"/>
    </g>
    <g className={styles.foliage} fill={`url(#${id}-green)`} stroke="#99bf8c" strokeWidth=".6">
      {[[58,48,-40],[111,25,-15],[170,27,18],[218,53,45],[35,127,-65],[51,148,-78],[79,168,-85],[111,182,-70],[262,130,65],[243,155,82],[213,176,90]].map(([x,y,a],i)=><g key={i} transform={`translate(${x} ${y}) rotate(${a})`}><path d="M0 8Q-19-7 0-33Q19-7 0 8Z"/><path d="M0 6V-27" fill="none"/></g>)}
    </g>
    {/* Four bamboo sprays frame the staggered blossoms. */}
    {[{x:43,y:75,a:-18},{x:40,y:149,a:-30},{x:244,y:70,a:18},{x:260,y:143,a:30}].map(({x,y,a},index)=><g key={index} transform={`translate(${x} ${y}) rotate(${a}) scale(.68)`} data-botanical="bamboo">
      <g className={styles.flower} style={{'--delay':`${index*200}ms`} as CSSProperties}>
        <path d="M0 71V-48" stroke="#589577" strokeWidth="4"/>
        {[-33,-9,15,39,63].map(y=><path key={y} d={`M-3 ${y}H3`} stroke="#c4d99a" strokeWidth="1.5"/>)}
        {[-30,-7,18,40].map((y,i)=><g key={i} transform={`translate(0 ${y}) scale(${i%2?-1:1} 1)`}>
          <path d="M0 5L32-10" stroke="#77a282" fill="none"/>
          <g className={styles.petal} style={{'--delay':`${180+index*200+i*90}ms`} as CSSProperties} fill={`url(#${id}-green)`}>
            <path d="M8 1Q11-22 32-34Q28-8 8 1M20-4Q39-18 53-15Q42-1 20-4M26-6Q49-3 52 12Q32 8 26-6"/>
          </g>
        </g>)}
      </g>
    </g>)}
    {blooms.map(({kind,x,y,color,size},index)=>{
      // Interleave the blooms and leave time for every flower to fully open.
      const delay=180+(index*7%12)*70;
      const fill=`url(#${id}-${color})`;
      return <g key={index} transform={`translate(${x} ${y}) scale(${size})`} data-botanical={kind}>
        <g className={styles.flower} style={{'--delay':`${delay}ms`} as CSSProperties}>
          {kind==='plum' && Array.from({length:5},(_,i)=><g key={i} transform={`rotate(${i*72})`}><path className={styles.petal} style={{'--delay':`${delay+i*45}ms`} as CSSProperties} d="M0 3C-13-2-19-14-13-23Q-7-30 0-24Q8-30 14-23C21-13 12-2 0 3Z" fill={fill} stroke={palettes[color][0]} strokeWidth=".8"/></g>)}
          {kind==='orchid' && <>
            {[-100,-48,0,48,100].map((a,i)=><g key={a} transform={`rotate(${a})`}><path className={styles.petal} style={{'--delay':`${delay+i*55}ms`} as CSSProperties} d="M0 7C-8-3-10-25 0-39C13-27 11-8 0 7Z" fill={fill} stroke={palettes[color][0]} strokeWidth=".8"/><path d="M0-4V-29" stroke={palettes[color][2]} opacity=".35"/></g>)}
            <path d="M-8 0Q0-8 8 0L12 13Q0 28-12 13Z" fill={fill} stroke="#fbefce"/><path d="M-4 7Q0 15 4 7" fill="none" stroke="#ae6c77" strokeWidth="2"/>
          </>}
          {kind==='chrysanthemum' && [1,.75,.5].map((s,j)=><g key={j} transform={`scale(${s})`}>
            {Array.from({length:18},(_,i)=><g key={i} transform={`rotate(${i*20+j*9})`}><path className={styles.petal} style={{'--delay':`${delay+j*130+i*12}ms`} as CSSProperties} d="M0 4Q-8-8-5-25Q-4-34 0-36Q6-31 5-24Q6-7 0 4Z" fill={fill} stroke={palettes[color][0]} strokeWidth=".7"/></g>)}
          </g>)}
          <g fill="#f3d79a" stroke="#fceac1" strokeWidth=".6">
            {Array.from({length:kind==='plum'?10:7},(_,i)=>{
              const a=i*2.4, r=kind==='plum'?8:4;
              return <g key={i}><path d={`M0 0L${Math.cos(a)*r} ${Math.sin(a)*r}`} fill="none"/><circle cx={Math.cos(a)*r} cy={Math.sin(a)*r} r="1.1"/></g>;
            })}
          </g>
        </g>
      </g>;
    })}
  </svg>;
}
