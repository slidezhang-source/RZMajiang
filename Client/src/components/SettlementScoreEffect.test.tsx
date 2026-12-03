import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { fullSettlement, liujuSettlement, multiHuSettlement } from '@engine/core/settlement';
import type { PlayerId, PlayerState, SettlementResult } from '@engine/types/game';
import type { GameEffect } from '../state/gameReducer';
import { settlementEffects } from './settlementEffects';
import { shouldShowSettlement } from './settlementVisibility';
import SettlementScoreEffect, { scorePresentation } from './SettlementScoreEffect';
import { chickenTransfers, displayedPattern, initialScoreTotals, patternTransfers, scoreDuration, scorePairs, scoreTransfers, scoreTransferStart, SCORE_ARRIVE_MS, SCORE_STEP_MS, SCORE_END_MS } from './settlementScoreTimeline';
const ids=[0,1,2,3] as const;
const players: PlayerState[] = ids.map(id => ({ id, hand: [], pengArea: [], gangArea: [], discardHistory: [], isTing: id !== 1, isBaoTing: false, hasBaoTing: false }));
const card={suit:'wan' as const,rank:1};
const result=fullSettlement(players,0,'zimo',undefined,['normal'],[],{0:4,1:5,2:0,3:0},{0:2,1:3,2:0,3:0},{0:true,1:false,2:true,3:true},{isSelfDraw:true,winningCard:card,flippedCard:card,fanPaiJiCards:[card]});
function verifyTotals(r: SettlementResult) {
  const totals={0:0,1:0,2:0,3:0};
  for(const effect of settlementEffects(r).map((e,id)=>({...e,id}))) {
    if(!['score_pattern_pair','score_pair'].includes(effect.kind)) continue;
    for(const step of scoreTransfers(effect)) {totals[step.from]-=step.amount;totals[step.to]+=step.amount;}
  }
  expect(totals).toEqual(r.totals);
}
describe('分数结算动画',()=>{
  it('翻鸡捉鸡后依次播放四个阶段，结算面板等待全部结束',()=>{
    const effects=settlementEffects(result).map((effect,id)=>({...effect,id}));
    expect(effects.map(e=>e.kind)).toEqual(['fan_ji','catch_ji','score_pattern','score_pattern_pair','score_ji','score_pair']);
    effects.forEach((_,i)=>expect(shouldShowSettlement(true,true,effects.slice(i))).toBe(false));
    expect(shouldShowSettlement(true,true,[])).toBe(true);
  });
  it('动画1只展示胡牌者单家的最终牌型分，动画2同时向三家收取',()=>{
    expect(scorePresentation(result,0,'pattern')).toBe(5);
    const effect={...settlementEffects(result).find(e=>e.kind==='score_pattern')!,id:1};
    const html=renderToStaticMarkup(<SettlementScoreEffect effect={effect} result={result} selfPlayerId={2}/>);
    expect(html.match(/data-score-player=/g)).toHaveLength(1);
    expect(patternTransfers(result,0).map(s=>[s.from,s.to,s.amount])).toEqual([[1,0,5],[2,0,5],[3,0,5]]);
    expect(scoreDuration({...effect,kind:'score_pattern_pair'})).toBe(SCORE_STEP_MS+SCORE_END_MS);
  });
  it('从胡牌者起逆时针产生六组配对，任何本人视角都不改变顺序',()=>{
    expect(scorePairs(0)).toEqual([[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]]);
    expect(scorePairs(2)).toEqual([[2,3],[2,0],[2,1],[3,0],[3,1],[0,1]]);
    expect(chickenTransfers(result).map(s=>[s.a,s.b])).toEqual(scorePairs(0));
    const effect={...settlementEffects(result).find(e=>e.kind==='score_pair')!,id:3};
    expect(scoreDuration(effect)).toBe(6*SCORE_STEP_MS+SCORE_END_MS);
    expect(initialScoreTotals(effect)).toEqual({0:15,1:-5,2:-5,3:-5});
    expect(chickenTransfers(result)[0]).toMatchObject({from:1,to:0,ji:9,gang:5,amount:14});
    verifyTotals(result);
  });
  it('鸡杠分只展示非零玩家，停留1.5秒；两两结算每425毫秒进入下一对',()=>{
    const effect={...settlementEffects(result).find(e=>e.kind==='score_ji')!,id:5};
    const html=renderToStaticMarkup(<SettlementScoreEffect effect={effect} result={result} selfPlayerId={2}/>);
    expect(html.match(/data-score-player=/g)).toHaveLength(2);
    expect(scoreDuration(effect)).toBe(1500);
    expect(SCORE_STEP_MS).toBe(425);
    const pair={...effect,kind:'score_pair' as const};
    expect(scoreDuration(pair)).toBe(2900);
    expect(chickenTransfers(result).map(s=>[s.a,s.b])).toEqual(scorePairs(0));
  });
  it('零鸡分和零杠分分别隐藏，保留非零项的正确标签',()=>{
    const effect={...settlementEffects(result).find(e=>e.kind==='score_ji')!,id:50};
    for (const [ji,gang,label,hidden] of [[4,0,'鸡分','杠分'],[0,2,'杠分','鸡分']] as const) {
      const r={...result,jiScores:{0:ji,1:0,2:0,3:0},gangScores:{0:gang,1:0,2:0,3:0}};
      const html=renderToStaticMarkup(<SettlementScoreEffect effect={effect} result={r} selfPlayerId={0}/>);
      expect(html.match(/data-score-player=/g)).toHaveLength(1);
      expect(html).toContain(`<small>${label}</small>`);
      expect(html).not.toContain(`<small>${hidden}</small>`);
      expect(html).not.toMatch(/<strong[^>]*>0<\/strong>/);
    }
    const empty={...result,jiScores:{0:0,1:0,2:0,3:0},gangScores:{0:0,1:0,2:0,3:0}};
    expect(renderToStaticMarkup(<SettlementScoreEffect effect={effect} result={empty} selfPlayerId={0}/>)).not.toContain('data-score-player');
  });
  it('自摸三家的牌型分同一时刻出发、300毫秒同时到账',()=>{
    const effect={...settlementEffects(result).find(e=>e.kind==='score_pattern_pair')!,id:6};
    expect(patternTransfers(result,0).map((_,i)=>scoreTransferStart(effect,i))).toEqual([0,0,0]);
    const html=renderToStaticMarkup(<SettlementScoreEffect effect={effect} result={result} selfPlayerId={0}/>);
    expect(html.match(/data-score-from=/g)).toHaveLength(3);
    expect(SCORE_ARRIVE_MS).toBe(300);
    expect(scoreDuration(effect)).toBe(775);
  });
  it('流局仍从庄家逐对查叫',()=>{
    const r={...liujuSettlement(players,{0:false,1:false,2:false,3:false}),dealer:2 as const};
    const effect={...settlementEffects(r).find(e=>e.kind==='score_pattern_pair')!,id:7};
    expect(patternTransfers(r,2).map((_,i)=>scoreTransferStart(effect,i))).toEqual([0,425,850,1275,1700,2125]);
    expect(scoreDuration(effect)).toBe(2900);
  });
  it('点炮只向点炮者收牌型分，鸡杠分仍然分开结算',()=>{
    const r=fullSettlement(players,0,'dianpao',2,['normal'],[],result.jiScores,result.gangScores,result.tingStatus);
    expect(patternTransfers(r,0).map(s=>s.from)).toEqual([2]);
    verifyTotals(r);
  });
  it('不同听牌组合、鸡杠互相抵消时，分阶段金额仍与权威净额相同',()=>{
    for(let mask=0;mask<16;mask++) {
      const ting=Object.fromEntries(ids.map(id=>[id,Boolean(mask&(1<<id))])) as Record<PlayerId,boolean>;
      ting[0]=true;
      const r=fullSettlement(players,0,'zimo',undefined,['normal'],[],{0:2,1:4,2:1,3:3},{0:4,1:2,2:5,3:1},ting);
      verifyTotals(r);
    }
  });
  it('一炮多响分别展示并收取各家牌型分，鸡杠结算只执行一次',()=>{
    const r=multiHuSettlement(players,[{playerId:2,patterns:['normal'],specialHu:[]},{playerId:3,patterns:['qing_yi_se'],specialHu:[]}],1,result.jiScores,result.gangScores,{0:true,1:false,2:true,3:true},{isSelfDraw:false,winningCard:card});
    const effects=settlementEffects(r).filter(e=>e.kind.startsWith('score_'));
    expect(effects.map(e=>[e.kind,e.player])).toEqual([['score_pattern',2],['score_pattern_pair',2],['score_pattern',3],['score_pattern_pair',3],['score_ji',2],['score_pair',2]]);
    expect(patternTransfers(r,3)[0]).toMatchObject({from:1,to:3,amount:r.huDetails![3]!.finalPatternScore});
    verifyTotals(r);
  });
  it('流局只执行牌型展示和查叫赔付，从庄家起按六组配对执行',()=>{
    const r={...liujuSettlement(players,{0:false,1:false,2:false,3:false}),dealer:2 as const};
    expect(settlementEffects(r).map(e=>[e.kind,e.player])).toEqual([['score_pattern',2],['score_pattern_pair',2]]);
    expect(patternTransfers(r,2).map(s=>[s.a,s.b])).toEqual(scorePairs(2));
    expect(ids.map(id=>displayedPattern(r,id))).toEqual([0,0,0,0]);
    verifyTotals(r);
  });
  it('流局四家全听时，开场同时展示各家的查叫牌型分',()=>{
    const ready=[1,2,3,4,5,6,7,8,9,2,3,4,5].map(rank=>({suit:'wan' as const,rank}));
    const r=liujuSettlement(players.map(p=>({...p,hand:ready})),{0:true,1:true,2:true,3:true});
    expect(r.pairResults).toEqual([]);
    expect(ids.every(id=>displayedPattern(r,id)>0)).toBe(true);
    const effect={...settlementEffects(r).find(e=>e.kind==='score_pattern')!,id:8};
    const html=renderToStaticMarkup(<SettlementScoreEffect effect={effect} result={r} selfPlayerId={0}/>);
    expect(html.match(/data-score-player=/g)).toHaveLength(ids.length);
    expect(scoreDuration(effect)).toBe(1500);
    verifyTotals(r);
  });
  it('责任鸡差额只进入对应配对，牌型分与鸡杠相互抵消也不漏播',()=>{
    const r=fullSettlement(players,0,'dianpao',1,['normal'],[],{0:0,1:5,2:0,3:0},{0:0,1:0,2:0,3:0},{0:true,1:true,2:true,3:true},{isSelfDraw:false,winningCard:card,discardRecords:[{playerId:0,card:{suit:'tiao',rank:1},claimedBy:2,claimType:'peng'}]});
    expect(patternTransfers(r,0)[0].amount).toBe(5);
    expect(chickenTransfers(r).find(s=>s.a===0&&s.b===1)?.amount).toBe(5);
    verifyTotals(r);
  });
});
