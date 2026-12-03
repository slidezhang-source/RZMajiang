import { allCards, cardKey, cardSort, cardsToCountMap, type Card } from '../types/card';
import type { ExchangeAction } from '../types/action';
import type { DecisionSnapshot } from '../types/snapshot';
import type { AgentStrategyProfile } from './types';
import { defaultExchangeCards, validateExchangeCards, type OpeningExchangeRules } from '../config/exchange';
import { missingSuitDistance } from '../config/game';
import { calculateShanten } from './features';
import { createSeededRandom, shuffle } from '../core/table';

export const exchangeKey = (cards: readonly Card[]) => cardSort([...cards]).map(cardKey).join(',');
const remove = (hand: readonly Card[], selected: readonly Card[]) => {
  const counts = cardsToCountMap([...selected]);
  return hand.filter(c => { const key=cardKey(c), n=counts.get(key)??0; if(n){counts.set(key,n-1);return false;}return true; });
};

function structure(hand: readonly Card[], route: 'speed'|'pairs'|'wan'|'tiao'|'tong'): number {
  const counts=cardsToCountMap([...hand]);
  let score=0;
  for (const [key,n] of counts) {
    score += n>=3 ? 10 : n===2 ? (route==='pairs'?12:6) : 0;
    if (route==='speed') {
      const c=hand.find(c=>cardKey(c)===key)!;
      for(const d of [1,2]) if(c.rank+d<=9 && counts.has(cardKey({...c,rank:c.rank+d}))) score+=d===1?3:1;
    }
  }
  if (!['speed','pairs'].includes(route)) score+=hand.filter(c=>c.suit===route).length*9;
  return score;
}

/** Representative concrete actions, not the exhaustive human legal-action space. */
export function exchangeCandidates(snapshot: DecisionSnapshot): ExchangeAction[] {
  const rules=snapshot.openingExchange;
  if(!rules) return [];
  const hand=cardSort(snapshot.self.hand), min=rules.mode==='equal'?rules.count:0, max=rules.mode==='equal'?rules.count:Math.min(rules.maxCount,hand.length);
  const routes=['speed','pairs','wan','tiao','tong'] as const;
  const best=new Map<string,{cards:Card[];score:number}>();
  const preferMissing = snapshot.gameRules?.missingSuit && snapshot.gameRules.allowedSuits.length === 3;
  const seen=new Set<string>();
  for(let mask=0;mask<2**hand.length;mask++) {
    const cards=hand.filter((_,i)=>mask&(1<<i));
    if(cards.length<min||cards.length>max||validateExchangeCards(hand,cards,rules)) continue;
    const fingerprint=exchangeKey(cards); if(seen.has(fingerprint))continue;seen.add(fingerprint);
    const kept=remove(hand,cards);
    for(const route of routes) {
      const key=`${cards.length}:${route}`, score=structure(kept,route);
      if(!best.has(key)||score>best.get(key)!.score)best.set(key,{cards,score});
    }
    if (preferMissing) for (const suit of snapshot.gameRules!.allowedSuits) {
      const key = `${cards.length}:remove-${suit}`;
      const score = structure(kept, 'speed') - 1000 * kept.filter(c => c.suit === suit).length;
      if (!best.has(key) || score > best.get(key)!.score) best.set(key, { cards, score });
    }
  }
  const unique=new Map<string,ExchangeAction>();
  for(const {cards} of best.values())unique.set(exchangeKey(cards),{type:'exchange',cards});
  if(!unique.size){const cards=defaultExchangeCards(hand,rules);unique.set(exchangeKey(cards),{type:'exchange',cards});}
  return [...unique.values()];
}

function donorPacket(pool: Card[], n: number, rules: OpeningExchangeRules): Card[] {
  // A public-information approximation: opponents tend to send weak structural tiles.
  // Never accesses a real opponent hand or the real wall.
  const donor=pool.slice(0,13);
  const groups=rules.sameSuit?['wan','tiao','tong'].map(s=>donor.filter(c=>c.suit===s)):[donor];
  const options=groups.filter(g=>g.length>=n).map(g=>[...g].sort((a,b)=>
    structure(remove(donor,[b]),'speed')-structure(remove(donor,[a]),'speed')).slice(0,n));
  options.sort((a,b)=>structure(remove(donor,b),'speed')-structure(remove(donor,a),'speed'));
  return options[0]??pool.slice(0,n);
}

export function chooseExchange(snapshot: DecisionSnapshot, profile: AgentStrategyProfile, choices=exchangeCandidates(snapshot)) {
  if(!snapshot.openingExchange||!choices.length)throw new Error('缺少换牌规则或合法候选');
  const unseen=remove(allCards().filter(c=>!snapshot.gameRules || snapshot.gameRules.allowedSuits.includes(c.suit)),snapshot.self.hand);
  let seed=2166136261;
  for(const c of `${exchangeKey(snapshot.self.hand)}:${JSON.stringify(snapshot.openingExchange)}`)seed=Math.imul(seed^c.charCodeAt(0),16777619);
  const random=createSeededRandom(seed);
  const samples=Array.from({length:16},()=>shuffle(unseen,random));
  const cache=new Map<string,{value:number;shanten:number}>();
  // Opening exchange takes place with a full wall. Invest more in value when already close to ting.
  const balancedWeight = profile === 'balanced'
    ? Math.max(0, Math.min(0.65, (4 - calculateShanten(snapshot.self.hand, 0)) * 0.2))
    : 0;
  const routeWeight = profile === 'high_variance' ? 1 : balancedWeight;
  const utility=(hand:Card[])=>{
    const key=exchangeKey(hand);const found=cache.get(key);if(found)return found;
    const shanten=calculateShanten(hand,0), counts=[...cardsToCountMap(hand).values()];
    const pairs=counts.reduce((sum,n)=>sum+Math.floor(n/2),0);
    const pungs=counts.filter(n=>n>=3).length;
    const flush=Math.max(...['wan','tiao','tong'].map(s=>hand.filter(c=>c.suit===s).length))/hand.length;
    const bigRoute=Math.max(Math.pow(flush,3)*7500,Math.pow(pairs/7,2)*7500,pungs*1500+pairs*250);
    const missing = missingSuitDistance({ ...snapshot.self, hand, gameRules: snapshot.gameRules,
      discardHistory: [], isTing: false });
    const missingSuitPenalty = missing > 0 ? 1800 + 2200 * missing : 0;
    const value=-missingSuitPenalty-shanten*(5000 - 3400 * routeWeight)+(shanten===0?1600:shanten<0?20000:0)
      +structure(hand,'speed')*12+bigRoute * routeWeight;
    const result={value,shanten};cache.set(key,result);return result;
  };
  const base=utility(snapshot.self.hand);
  const ranked=choices.map(action=>{
    const kept=remove(snapshot.self.hand,action.cards);
    const outcomes=samples.map(sample=>utility([...kept,...(snapshot.openingExchange!.source==='players'
      ?donorPacket(sample,action.cards.length,snapshot.openingExchange!) : sample.slice(0,action.cards.length))]));
    const mean=outcomes.reduce((n,o)=>n+o.value,0)/outcomes.length;
    const downside=outcomes.reduce((n,o)=>n+Math.max(0,base.value-o.value),0)/outcomes.length;
    const worsening=outcomes.filter(o=>o.shanten>base.shanten+1).length/outcomes.length;
    const score=mean-(0.65 - 0.53 * routeWeight)*downside-worsening*2500;
    return {action,score,meanShanten:outcomes.reduce((n,o)=>n+o.shanten,0)/outcomes.length};
  }).sort((a,b)=>b.score-a.score||a.action.cards.length-b.action.cards.length||exchangeKey(a.action.cards).localeCompare(exchangeKey(b.action.cards)));
  const best=ranked[0];
  return {action:best.action,rationale:`${profile==='high_variance'?'赌狗V2：保留大牌路线':profile==='balanced'?'均衡：按起手距离权衡速度与牌型':'保守V3：优先进度并控制退步'}；换${best.action.cards.length}张，${base.shanten}向听→采样均值${best.meanShanten.toFixed(2)}；16组公平信息样本（非真实胜率）。`};
}
