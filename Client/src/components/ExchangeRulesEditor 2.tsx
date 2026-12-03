import type { OpeningExchangeRules } from '@engine/config/exchange';
import styles from './ExchangePanel.module.css';

export default function ExchangeRulesEditor({value, onChange, disabled=false}: {
  value?: OpeningExchangeRules | null; onChange:(value:OpeningExchangeRules|null)=>void; disabled?:boolean;
}) {
  const count=value ? value.mode==='equal'?value.count:value.maxCount : 3;
  const max=value?.mode==='equal'?(value.sameSuit?5:13):14;
  const setCount=(n:number)=>{ if(!value)return;const bounded=Math.max(value.mode==='equal'?1:0,Math.min(max,Math.round(n)||0));onChange(value.mode==='equal'?{...value,count:bounded}:{...value,maxCount:bounded}); };
  return <fieldset className={styles.rules} disabled={disabled}>
    <legend>开局换牌</legend>
    <label><input type="checkbox" checked={Boolean(value)} onChange={e=>onChange(e.target.checked?{mode:'equal',count:3,sameSuit:true,source:'players'}:null)}/>启用开局换牌</label>
    {value && <>
      <label>换牌模式<select value={value.mode} onChange={e=>onChange(e.target.value==='equal'?{mode:'equal',count:Math.max(1,Math.min(value.sameSuit?5:13,count)),sameSuit:value.sameSuit,source:'wall'}:{mode:'free',maxCount:count,sameSuit:value.sameSuit,source:'wall'})}>
        <option value="equal">等量换牌</option><option value="free">自由换牌</option>
      </select></label>
      <label>{value.mode==='equal'?'换牌数量':'最多换牌数量'}<input aria-label={value.mode==='equal'?'换牌数量':'最多换牌数量'} type="number" min={value.mode==='equal'?1:0} max={max} step="1" value={count} onChange={e=>setCount(Number(e.target.value))}/></label>
      <label><input type="checkbox" checked={value.sameSuit} onChange={e=>onChange(value.mode==='equal'?{...value,sameSuit:e.target.checked,count:Math.min(e.target.checked?5:13,value.count)}:{...value,sameSuit:e.target.checked})}/>要求同花色</label>
      <small>等量＋同花色最多5张；启用时超出数量会调整为5，请保存确认。自由模式始终允许不换。</small>
      <label>换牌来源<select value={value.source} onChange={e=>onChange(value.mode==='equal'?{...value,source:e.target.value as 'players'|'wall'}:value)}>
        <option value="wall">牌墙递补</option>{value.mode==='equal'&&<option value="players">玩家互换（随机顺／逆时针）</option>}
      </select></label>
      <small>牌墙递补：补完后，换出牌回到正常摸牌顺序的末尾。</small>
    </>}
  </fieldset>;
}
