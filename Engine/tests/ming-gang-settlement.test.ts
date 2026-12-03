import { describe, expect, it } from 'vitest';
import { fullSettlement, multiHuSettlement } from '../core/settlement';
import { calcGangScore } from '../core/rules';
import { createScoringRules, DEFAULT_SCORING_RULES } from '../config/scoring';
import type { PlayerId, PlayerState, SettlementResult } from '../types/game';

const ids=[0,1,2,3] as const;
const card={suit:'wan' as const,rank:1};
function players(): PlayerState[] {
  const ps=ids.map(id=>({id,hand:[],pengArea:[],gangArea:[],discardHistory:[],isTing:true,isBaoTing:false,hasBaoTing:false})) as PlayerState[];
  ps[0].gangArea=[{type:'ming',cards:[card,card,card,card],fromPlayer:1}];
  return ps;
}
const zero={0:0,1:0,2:0,3:0};
const allTing={0:true,1:true,2:true,3:true};
function check(r: SettlementResult, expected: number[]) {
  expect(ids.map(id=>r.scoreBreakdowns[id].gang)).toEqual(expected);
  expect(Object.values(r.totals).reduce((a,b)=>a+b,0)).toBe(0);
  for(const id of ids) expect(r.scoreBreakdowns[id].total).toBe(r.totals[id]);
}
function settle(ting=allTing, ps=players(), rules=DEFAULT_SCORING_RULES) {
  const scores=Object.fromEntries(ps.map(p=>[p.id,calcGangScore(p,rules)])) as Record<PlayerId,number>;
  return fullSettlement(ps,2,'dianpao',3,['normal'],[],zero,scores,ting,undefined,rules);
}
describe('明杠只针对放杠者',()=>{
  it('三家均听时只向放杠者收5分，其余两家没有杠分收付',()=>{
    const r=settle();check(r,[5,-5,0,0]);
    expect(r.gangScoresByOpponent?.[0]).toEqual({1:5,2:0,3:0});
  });
  it('明杠者未听，只反赔给已听的放杠者',()=>check(settle({...allTing,0:false}),[-5,5,0,0]));
  it('明杠者及放杠者均未听，即使其余两家听牌也不结这笔杠',()=>check(settle({...allTing,0:false,1:false}),[0,0,0,0]));
  it('明杠者听牌，放杠者未听，仍向放杠者收取',()=>check(settle({...allTing,1:false}),[5,-5,0,0]));
  it('两笔明杠分别指向两位放杠者，不向第三人收费',()=>{
    const ps=players();ps[0].gangArea.push({type:'ming',cards:[card,card,card,card],fromPlayer:2});
    check(settle(allTing,ps),[10,-5,-5,0]);
  });
  it('明杠和暗杠补杠混合时，暗补杠仍向三家计分',()=>{
    const ps=players();ps[0].gangArea.push({type:'an',cards:[card,card,card,card]},{type:'bu',cards:[card,card,card,card]});
    check(settle(allTing,ps),[50,-20,-15,-15]);
  });
  it('自定义明杠分和一炮多响复用同一逐对规则',()=>{
    const rules=createScoringRules({gangScores:{ming:11}});
    check(settle(allTing,players(),rules),[11,-11,0,0]);
    const r=multiHuSettlement(players(),[{playerId:2,patterns:['normal'],specialHu:[]},{playerId:3,patterns:['normal'],specialHu:[]}],1,zero,{...zero,0:5},allTing,{isSelfDraw:false,winningCard:card});
    check(r,[5,-5,0,0]);
  });
  it('烧杠时包含明杠在内的全部杠分仍作废',()=>{
    const r=fullSettlement(players(),2,'dianpao',0,['normal'],['gang_shang_pao'],zero,zero,allTing);
    check(r,[0,0,0,0]);
  });
  it('不会把缺少来源的明杠当作三家都要付的杠',()=>{
    const ps=players();ps[0].gangArea[0].fromPlayer=undefined;
    check(settle(allTing,ps),[0,0,0,0]);
  });
});
