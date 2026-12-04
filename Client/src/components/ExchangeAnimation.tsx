import TileFace from './TileFace';
import {useContext} from 'react';
import {TableSeats, tableSeatIndex} from './TableSeats';
import { useEffect, useRef, type CSSProperties } from 'react';
import { cardName } from '@engine/types/card';
import type { PlayerId } from '@engine/types/game';
import type { UIState } from '../state/gameReducer';
import { tileImage } from '../utils/tileMap';
import { EXCHANGE_DURATION_MS, exchangeHandLayout } from './exchangeMotion';
import styles from './ExchangePanel.module.css';

type Exchange = NonNullable<UIState['exchangeAnimation']>;
export function ExchangeAnimation({value,selfPlayerId,onComplete}:{value:Exchange;selfPlayerId:PlayerId;onComplete:()=>void}) {
  const ids=useContext(TableSeats);
  const complete=useRef(onComplete);
  complete.current=onComplete;
  useEffect(()=>{const timer=setTimeout(()=>complete.current(),EXCHANGE_DURATION_MS);return()=>clearTimeout(timer);},[value]);
  const positions=[[500,490],[820,300],[500,110],[180,300]];
  const label=value.source==='wall'?'牌墙递补':value.direction===2?'对家换牌':value.direction===1?'逆时针换牌':'顺时针换牌';
  return <div className={styles.animation} aria-label={`换牌进行中：${label}`}>
    <svg viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true">
      {ids.filter(id=>value.counts[id]>0).map(id=>{
        const from=positions[tableSeatIndex(ids,selfPlayerId,id)];
        const to=value.source==='wall'?[500,270]:positions[tableSeatIndex(ids,selfPlayerId,ids[(ids.indexOf(id)+(value.direction??1)+ids.length)%ids.length])];
        const path=value.source==='wall'||value.direction===2?`M ${from} L ${to}`:
          `M ${from} Q ${from[0]+to[0]-500} ${from[1]+to[1]-300} ${to}`;
        return <g key={id} className={styles.route} data-direction={value.direction}>
          <path d={path} className={styles.trail}/>
          <g className={styles.packet}>
            <rect x="-23" y="-27" width="38" height="52" rx="5"/>
            <rect x="-17" y="-23" width="38" height="52" rx="5"/>
            <text x="2" y="8" textAnchor="middle">{value.counts[id]}</text>
            <animateMotion path={path} dur="1.1s" begin=".25s" fill="freeze" calcMode="spline" keyTimes="0;1" keySplines=".4 0 .2 1"/>
          </g>
        </g>;
      })}
    </svg>
    <strong role="status">{value.source==='wall'?'▣':value.direction===2?'⇅':value.direction===1?'↺':'↻'} {label}</strong>
  </div>;
}

export function ExchangeHand({value}:{value:Exchange}) {
  const layout=exchangeHandLayout(value.kept,value.incoming);
  const total=layout.length;
  const remaining=value.originalHand.map((card,index)=>({card,index}));
  const outgoingIndices=value.outgoing.map(card=>{
    const index=remaining.findIndex(entry=>entry.card.suit===card.suit&&entry.card.rank===card.rank);
    return index<0?0:remaining.splice(index,1)[0].index;
  });
  return <div className={styles.exchangeHand} data-card-zone="hand" style={{'--count':total} as CSSProperties} aria-label="换入牌展示并插入手牌">
    {layout.map(entry=><TileFace key={entry.id} src={tileImage(entry.card)} alt={cardName(entry.card)}
      data-incoming={entry.incoming} className={entry.incoming?styles.incoming:styles.kept}
      style={{'--origin':entry.incoming?entry.from:remaining[entry.from]?.index??entry.from,'--from':entry.from,'--to':entry.to} as CSSProperties}/>)}
    {value.outgoing.map((card,i)=><TileFace key={`out-${i}`} src={tileImage(card)} alt="" className={styles.outgoing}
      style={{'--from':outgoingIndices[i]} as CSSProperties}/>)}
    {value.incoming.length>0&&<span className={styles.receivedLabel}>换入 {value.incoming.length} 张 · 正在理牌</span>}
  </div>;
}
