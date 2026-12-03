import {tableSeatIndex} from './TableSeats';
import { useEffect, useState, type CSSProperties } from 'react';
import type { PlayerId, SettlementResult } from '@engine/types/game';
import type { GameEffect } from '../state/gameReducer';
import { burnedChickenPlayer } from './chickenHighlightState';
import { settlementSeats, displayedPattern, initialScoreTotals, scoreDuration, scoreTransfers, seatOrder, scoreTransferStart, SCORE_STEP_MS, SCORE_ARRIVE_MS } from './settlementScoreTimeline';
import styles from './SettlementScoreEffect.module.css';

const POSITIONS = ['bottom', 'right', 'top', 'left'] as const;
const signed = (value: number) => value > 0 ? `+${value}` : `${value}`;
export type ScoreStage = 'pattern' | 'ji' | 'gang';
const SEAT_POINTS = { bottom: [50,87], right: [78,50], top: [50,13], left: [22,50] } as const;
const name = (id: PlayerId) => `玩家${'ABCD'[id]}`;

export function scorePresentation(result: SettlementResult, id: PlayerId, stage: ScoreStage) {
  if (stage === 'pattern') return displayedPattern(result,id);
  if (result.paymentType === 'liuju' || burnedChickenPlayer(result) === id) return 0;
  const raw = stage === 'ji' ? result.jiScores[id] : result.gangScores[id];
  return result.tingStatus[id] ? raw : -raw;
}
export function visibleScoreValues(result: SettlementResult, id: PlayerId, stage: ScoreStage): number[] {
  return stage === 'pattern' ? [scorePresentation(result,id,stage)] : [scorePresentation(result,id,'ji'),scorePresentation(result,id,'gang')];
}

export default function SettlementScoreEffect({effect,result,selfPlayerId}: {
  effect: GameEffect; result: SettlementResult; selfPlayerId: PlayerId;
}) {
  const positionFor = (id: PlayerId, self: PlayerId) => POSITIONS[tableSeatIndex(settlementSeats(result),self,id)];
  const [clock,setClock]=useState({id:effect.id,elapsed:0});
  const elapsed=clock.id===effect.id ? clock.elapsed : 0;
  const duration=scoreDuration(effect);
  const transferStage=effect.kind==='score_pattern_pair'||effect.kind==='score_pair';
  useEffect(()=>{
    if (!transferStage) return;
    setClock({id:effect.id,elapsed:0});
    const times=new Set<number>();
    for(let t=0;t<duration;t+=SCORE_STEP_MS) { times.add(t); times.add(t+SCORE_ARRIVE_MS); }
    const timers=[...times].filter(t=>t<duration).map(t=>window.setTimeout(()=>setClock({id:effect.id,elapsed:t}),t));
    return ()=>timers.forEach(window.clearTimeout);
  },[effect.id,duration,transferStage]);
  const steps=transferStage ? scoreTransfers(effect) : [];
  const finished=transferStage && elapsed >= scoreTransferStart(effect,Math.max(0,steps.length-1))+SCORE_ARRIVE_MS;
  const totals=transferStage ? initialScoreTotals(effect) : null;
  if(totals) steps.forEach((payment,i)=>{
    if(elapsed>=scoreTransferStart(effect,i)+SCORE_ARRIVE_MS){ totals[payment.from]-=payment.amount; totals[payment.to]+=payment.amount; }
  });
  const finalStage=effect.kind==='score_pair'||result.paymentType==='liuju'&&transferStage;
  const displayed=effect.kind==='score_pattern' && result.paymentType!=='liuju' ? [effect.player]
    : seatOrder(effect.player, settlementSeats(result));
  const stage=transferStage ? 'pair' : effect.kind==='score_pattern' ? 'pattern' : 'ji';
  return <div className={styles.layer} data-effect-id={effect.id} data-effect-kind={effect.kind}>
    <div className={styles.field}>
      {(stage === 'pattern' || transferStage) && <div className={styles.stageTitle}>
        {finished && finalStage ? '本局总分' : effect.kind === 'score_pair' ? '鸡杠结算' : '牌型分'}
      </div>}
      {steps.map((payment,i)=>{
        const start=scoreTransferStart(effect,i);
        if(payment.amount<=0 || elapsed<start || elapsed>=start+SCORE_ARRIVE_MS) return null;
        const from=SEAT_POINTS[positionFor(payment.from,selfPlayerId)],to=SEAT_POINTS[positionFor(payment.to,selfPlayerId)];
        return <strong key={i} className={styles.transfer} data-score-from={payment.from} data-score-to={payment.to}
          style={{'--from-x':from[0],'--from-y':from[1],'--to-x':to[0],'--to-y':to[1],'--transfer-duration':`${SCORE_ARRIVE_MS}ms`} as CSSProperties}>{payment.amount}</strong>;
      })}
      {displayed.map(id=>{
        const values=totals ? [finished&&finalStage ? result.totals[id] : totals[id]] : visibleScoreValues(result,id,stage as ScoreStage);
        const entries = values.map((value, i) => ({ value, i })).filter(({ value }) => totals || stage === 'pattern' || value !== 0);
        if (entries.length === 0) return null;
        const position = positionFor(id, selfPlayerId);
        const [x, y] = SEAT_POINTS[position];
        return <div key={`${effect.id}-${id}`} className={styles.score} data-seat={position}
          style={{left: `${x}%`, top: `${y}%`}}
          data-score-player={id} data-score-stage={stage} role="status" aria-label={`${name(id)}，${entries.map(({value,i}) =>
            (stage === 'ji' ? (i === 0 ? '鸡分' : '杠分') : '') + signed(value)).join('，')}`}>
          {entries.map(({value,i})=><div className={styles.value} key={i}>
            {stage === 'ji' && <small>{i === 0 ? '鸡分' : '杠分'}</small>}
            <strong className={`${styles.number} ${styles.reveal} ${value<0?styles.negative:value===0?styles.zero:''}`}>{signed(value)}</strong>
          </div>)}
        </div>;
      })}
    </div>
  </div>;
}
