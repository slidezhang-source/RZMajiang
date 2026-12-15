import TileFace from './TileFace';
import { useId } from 'react';
import { cardName, type Card } from '@engine/types/card';
import { tileBack, tileImage } from '../utils/tileMap';
import type { HuVariant } from './huVariants';
import styles from './HuEffect.module.css';

type Role = 'discard' | 'receive' | 'zimo';

function Plum({ pigment, departing }: { pigment: string; departing: boolean }) {
  return <>
    <path d="M15 109Q50 110 74 95T125 75Q147 67 164 32L169 20Q161 53 147 69L155 66Q141 77 126 80Q97 84 76 101Q50 114 15 111Z" fill="#99785b" stroke="#ceb58e" strokeWidth=".7"/>
    <path d="M52 106Q47 91 31 79M124 79Q126 57 139 44M144 68Q159 61 174 58" fill="none" stroke="#b89b75" strokeWidth="1.3"/>
    {(departing ? [[41,88,.76],[170,58,.45]] : [[41,88,.76],[153,55,1],[136,46,.7],[170,58,.45]]).map(([x,y,k]) =>
      <g key={x} transform={`translate(${x} ${y}) scale(${k})`}><g className={styles.bloom}>
        {[0,72,144,216,288].map(a => <path key={a} transform={`rotate(${a})`} d="M0 1C-8-1-11-10-7-14Q-3-18 0-15Q6-18 8-12Q11-5 0 1Z" fill={pigment} stroke="#f2bfab" strokeWidth=".7"/>)}
        {[-65,-30,0,36,70].map(a => <g key={a} transform={`rotate(${a})`}><path d="M0 2Q-1-2 0-6" stroke="#edc38c" fill="none"/><circle cy="-6" r="1.2" fill="#ffe0a3"/></g>)}
      </g></g>)}
    {departing && <path className={styles.petalfall} d="M152 55Q142 48 146 42Q157 40 152 55Z" fill={pigment} stroke="#f2bfab" strokeWidth=".7"/>}
    <ellipse cx="32" cy="79" rx="3" ry="5" transform="rotate(-35 32 79)" fill={pigment}/>
  </>;
}

function Orchid({ pigment, leaf, departing }: { pigment: string; leaf: string; departing: boolean }) {
  return <>
    <g fill={leaf} stroke="#9db77f" strokeWidth=".7">
      <path d="M88 116Q36 102 21 57Q46 89 88 116ZM89 117Q59 82 53 28Q73 66 89 117ZM91 116Q114 64 157 54Q123 71 91 116ZM89 118Q139 84 175 92Q142 93 89 118Z"/>
    </g>
    <path d="M87 117Q131 91 139 28M125 69Q143 68 155 53" fill="none" stroke="#a5ad78" strokeWidth="1.6"/>
    {(departing ? [[155,59,.64]] : [[138,40,1],[155,59,.64]]).map(([x,y,k])=><g key={x} transform={`translate(${x} ${y}) rotate(15) scale(${k})`}><g className={styles.bloom}>
      {[-94,-41,7,57,102].map(a=><g key={a} transform={`rotate(${a})`}><path d="M0 3Q-10-13-3-26Q9-17 0 3Z" fill={pigment} stroke="#e6d5c2" strokeWidth=".7"/><path d="M0 1Q-3-9-3-20" fill="none" stroke="#9c859a" strokeWidth=".65"/></g>)}
      <path d="M-5 0Q0-4 5 0L8 7Q0 17-8 7Z" fill="#d4a8b2" stroke="#f2dfbc"/><circle r="2.5" fill="#e5c278"/>
    </g></g>)}
  </>;
}

function Lotus({ pigment, leaf, departing }: { pigment: string; leaf: string; departing: boolean }) {
  return <>
    <g className={styles.water} stroke="#bdc6aa" strokeWidth=".8" fill="none">
      <ellipse cx="96" cy="109" rx="74" ry="10" strokeDasharray="96 13 48 9"/>
      <ellipse cx="97" cy="108" rx="51" ry="5" opacity=".65"/>
    </g>
    <path d="M35 103Q57 89 85 103L69 105L82 108Q54 113 35 103Z" fill={leaf} stroke="#94aa83" strokeWidth=".8"/>
    <g transform={departing ? "translate(136 99) scale(.55 .78)" : "translate(136 94)"}><g className={styles.bloom}>
      {(departing ? [-18,0,18] : [-64,-34,0,34,64]).map(a=><g key={a} transform={`rotate(${a})`}><path d="M0 5Q-12-7-9-18Q-4-24 0-33Q16-13 8-3Q5 2 0 5Z" fill={pigment} stroke="#f0d1bd" strokeWidth=".9"/><path d="M0 3Q3-10 0-25" stroke="#ce9298" strokeWidth=".7" fill="none"/></g>)}
      <path d="M-17-8Q-3-10 0-1Q7-11 18-10Q14 6 0 7Q-11 7-17-8Z" fill={pigment} stroke="#efc6af"/>
    </g></g>
  </>;
}

export default function HuEffect({variant, mode, card}: {variant: HuVariant; mode: Role; card: Card}) {
  const id = useId();
  const pigment = `url(#${id}-petal)`;
  const leaf = `url(#${id}-leaf)`;
  const colors = {plum:['#fde0d2','#ca7676','#883d50'], orchid:['#fff1d5','#c4b0cd','#796483'], lotus:['#fff1df','#dfb2ab','#ad6875']}[variant];
  return <div className={`${styles.effect} ${styles[variant]} ${styles[mode]}`} data-motion="hu" data-hu-variant={variant} data-hu-choreography={mode}>
    <div className={styles.scene}>
      <svg className={styles.painting} viewBox="0 0 192 135" aria-hidden="true">
        <defs>
          <linearGradient id={`${id}-petal`} x2=".16" y2="1">{colors.map((c,i)=><stop key={c} offset={i/2} stopColor={c}/>)}</linearGradient>
          <linearGradient id={`${id}-leaf`} x2=".8" y2="1"><stop stopColor="#b4c68a"/><stop offset=".52" stopColor="#639279"/><stop offset="1" stopColor="#315e50"/></linearGradient>
        </defs>
        {variant === 'plum' ? <Plum departing={mode === 'discard'} pigment={pigment}/> : variant === 'orchid' ? <Orchid departing={mode === 'discard'} pigment={pigment} leaf={leaf}/> : <Lotus departing={mode === 'discard'} pigment={pigment} leaf={leaf}/>}
      </svg>
      <div className={styles.travel}><div className={styles.turn}>
        <TileFace className={styles.face} src={tileImage(card)} alt={cardName(card)} draggable={false}/>
        {mode === 'zimo' && <TileFace className={styles.back} src={tileBack()} alt="" draggable={false}/>}
      </div></div>
    </div>
    <strong>{mode === 'zimo' ? '自摸' : mode === 'receive' ? '点炮胡' : '放炮'}</strong>
  </div>;
}
