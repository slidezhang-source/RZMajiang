import { describe, expect, it } from 'vitest';
import { fullSettlement } from '@engine/core/settlement';
import { calcGangScore } from '@engine/core/rules';
import type { PlayerState, SettlementResult } from '@engine/types/game';
import { settlementScoreSummary } from './settlementScoreSummary';
import { chickenTransfers } from './settlementScoreTimeline';
const ids=[0,1,2,3] as const, card={suit:'tiao' as const,rank:1};
const ps:PlayerState[]=ids.map(id=>({id,hand:[],pengArea:[],gangArea:[],discardHistory:[],isTing:true,isBaoTing:false,hasBaoTing:false}));
const zero={0:0,1:0,2:0,3:0};
function result():SettlementResult {return fullSettlement(ps,0,'zimo',undefined,['normal'],[],{...zero,0:3},zero,{0:true,1:true,2:true,3:true});}
describe('结算行展示自己的单家牌值',()=>{
  it('胡牌者显示单家牌型分，其他人0，不显示本局净额',()=>{
    const r=result();expect(r.scoreBreakdowns[0].pattern).toBe(15);
    expect(settlementScoreSummary(r,0,'pattern').uniform).toBe(5);
    expect(settlementScoreSummary(r,1,'pattern').uniform).toBe(0);
    expect(settlementScoreSummary(r,0,'ji').uniform).toBe(3);
  });
  it('流局听牌者0，未听牌者对同分听牌者合并，不同分则展开',()=>{
    const r={...result(),paymentType:'liuju' as const,tingStatus:{0:false,1:true,2:true,3:true},liujuPatternScores:{0:0,1:3,2:8,3:13}};
    expect(settlementScoreSummary(r,0,'pattern').entries).toEqual([{playerId:1,value:-3},{playerId:2,value:-8},{playerId:3,value:-13}]);
    expect(settlementScoreSummary(r,1,'pattern').uniform).toBe(0);
    r.liujuPatternScores={0:0,1:3,2:3,3:3};expect(settlementScoreSummary(r,0,'pattern').uniform).toBe(-3);
    expect(settlementScoreSummary(r,0,'gang').uniform).toBe(0);
  });
  it('责任鸡向来源玩家多收，未听时也只对该来源多反赔',()=>{
    const r=result();r.responsibilityJi={0:{1:2}};
    expect(settlementScoreSummary(r,0,'ji').entries).toEqual([{playerId:1,value:5},{playerId:2,value:3},{playerId:3,value:3}]);
    r.tingStatus[0]=false;
    expect(settlementScoreSummary(r,0,'ji').entries).toEqual([{playerId:1,value:-5},{playerId:2,value:-3},{playerId:3,value:-3}]);
    r.tingStatus[1]=false;expect(settlementScoreSummary(r,0,'ji').uniform).toBe(-3);
  });
  it('明杠只显示来源玩家，动画六组配对也只在对应配对计入',()=>{
    const players=structuredClone(ps);players[0].gangArea=[{type:'ming',cards:[card,card,card,card],fromPlayer:1}];
    const r=fullSettlement(players,2,'dianpao',3,['normal'],[],zero,{...zero,0:calcGangScore(players[0])},{0:true,1:true,2:true,3:true});
    expect(settlementScoreSummary(r,0,'gang').entries).toEqual([{playerId:1,value:5}]);
    const gang=chickenTransfers(r).filter(step=>step.gang!==0);
    expect(gang).toHaveLength(1);expect(gang[0]).toMatchObject({from:1,to:0,amount:5});
    r.tingStatus[0]=false;expect(settlementScoreSummary(r,0,'gang').entries).toEqual([{playerId:1,value:-5}]);
    r.tingStatus[1]=false;expect(settlementScoreSummary(r,0,'gang').uniform).toBe(0);
  });
});
