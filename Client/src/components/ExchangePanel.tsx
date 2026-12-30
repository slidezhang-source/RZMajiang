import { useEffect, useState } from 'react';
import { cardKey, type Card } from '@engine/types/card';
import { validateExchangeCards, type OpeningExchangeRules } from '@engine/config/exchange';
import type { PlayerId } from '@engine/types/game';
import type { DecisionSnapshot } from '@engine/types/snapshot';
import { expertExchange } from '@engine/agent/expert';
import { chooseExchange } from '@engine/agent/exchange';
import type { AgentStrategyProfile } from '@engine/agent/types';
import type { ExchangeAction } from '@engine/types/action';
import PlayerHand from './PlayerHand';
import styles from './ExchangePanel.module.css';

export default function ExchangePanel({hand,rules,submitted,selfPlayerId,enabled,onSubmit,snapshot,profile,error}: {
  hand:Card[];rules:OpeningExchangeRules;submitted:PlayerId[];selfPlayerId:PlayerId;enabled:boolean;
  onSubmit:(action:ExchangeAction)=>void;snapshot?:DecisionSnapshot;profile:AgentStrategyProfile;error?:string|null;
}) {
  const [selected,setSelected]=useState<number[]>([]);
  const [recommendError,setRecommendError]=useState('');
  const [thinking,setThinking]=useState(false);
  const [recommend,setRecommend]=useState(0);
  const locked=submitted.includes(selfPlayerId)||!enabled;
  const cards=selected.map(i=>hand[i]);
  const max=rules.mode==='equal'?rules.count:Math.min(rules.maxCount,hand.length);
  const reason=validateExchangeCards(hand,cards,rules);
  useEffect(()=>{
    if(!recommend||!snapshot)return;
    let cancelled=false;
    const timer=setTimeout(()=>{
      try {
        const action = profile === 'expert' ? expertExchange(snapshot) : chooseExchange(snapshot, profile).action;
        if(cancelled)return;
        const remaining=[...action.cards];const indices:number[]=[];
        hand.forEach((card,i)=>{const j=remaining.findIndex(c=>cardKey(c)===cardKey(card));if(j>=0){indices.push(i);remaining.splice(j,1);}});
        setSelected(indices);setRecommendError('');
      } catch(e){if(!cancelled)setRecommendError(e instanceof Error?e.message:'推荐失败');}
      finally{if(!cancelled)setThinking(false);}
    },0);
    return ()=>{cancelled=true;clearTimeout(timer);};
  },[recommend,snapshot,profile,hand]);
  return <section className={styles.panel} aria-label="开局换牌">
    <PlayerHand hand={hand} lastDrawnIndex={null} canDiscard={false} legalDiscards={[]} recommendedAction={null} onDiscard={()=>{}}
      exchange={{selected,canToggle:i=>!locked&&!thinking&&(selected.includes(i)||(cards.length<max&&(!rules.sameSuit||cards.length===0||hand[i].suit===cards[0].suit))),
        onToggle:i=>{setRecommendError('');setSelected(current=>current.includes(i)?current.filter(n=>n!==i):[...current,i]);}}}/>
    {(error || recommendError) && <div className={styles.message} role="alert">{error || recommendError}</div>}
    <div className={styles.actions}>
      <button disabled={locked||thinking} onClick={()=>{setSelected([]);setRecommendError('');}}>清空</button>
      <button disabled={locked||thinking||!snapshot} onClick={()=>{setThinking(true);setRecommend(n=>n+1);}}>推荐选牌</button>
      {rules.mode==='free'&&<button disabled={locked||thinking} onClick={()=>onSubmit({type:'exchange',cards:[]})}>不换牌</button>}
      <button disabled={locked||thinking||Boolean(reason)} onClick={()=>onSubmit({type:'exchange',cards})}>确认换牌</button>
    </div>
  </section>;
}
