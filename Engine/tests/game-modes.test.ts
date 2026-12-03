import {describe, it, expect} from 'vitest';
import {GameEngine} from '../engine';
import {validateGameRules, isFlowerPig, activePlayerIds, type GameRules} from '../config/game';
import {createScoringRules} from '../config/scoring';
import {createPlayer, isCompleteWall} from '../core/table';
import {buildNoShuffleWall} from '../core/noShuffle';
import {canPlayerHu, canPlayerSelfDraw, getPlayerTingCards, getBaoTingDiscards, getAvailableActions} from '../core/rules';
import {getSettlementTingStatus, liujuSettlement, fullSettlement} from '../core/settlement';
import {allCards, type Card, type Suit} from '../types/card';
import type {SettlementResult, PlayerId} from '../types/game';
import type {DecisionSnapshot} from '../types/snapshot';
const w=(rank:number):Card=>({suit:'wan',rank});
const t=(rank:number):Card=>({suit:'tiao',rank});
const c=(rank:number):Card=>({suit:'tong',rank});
const rules=(mode:GameRules['mode']='standard', allowedSuits:Suit[]=['wan','tiao','tong']):GameRules=>({mode,allowedSuits,missingSuit:true});
const ready=[w(1),w(1),w(1),w(2),w(2),w(2),w(3),w(3),w(3),t(1),t(1),t(1),t(2)];

describe('缺一门',()=>{
 it('旧配置默认标准三花色关闭；拒绝非法模式、花色和开关',()=>{
  expect(validateGameRules()).toMatchObject({mode:'standard',missingSuit:false,allowedSuits:['wan','tiao','tong']});
  for(const value of [{...rules(),allowedSuits:['wan']},{...rules(),allowedSuits:['wan','wan']},{...rules(),mode:'bad'},{...rules(),missingSuit:1}]) expect(()=>validateGameRules(value)).toThrow();
 });
 it('手牌、碰和全部类型杠均计入花猪，弃牌不计入；关闭不限制',()=>{
  const p={...createPlayer(0),gameRules:rules(),hand:[w(1)],pengArea:[t(1)]};
  for(const type of ['ming','an','bu'] as const) expect(isFlowerPig({...p,gangArea:[{type,cards:[c(1),c(1),c(1),c(1)]}]})).toBe(true);
  expect(isFlowerPig({...p,discardHistory:[c(1)]})).toBe(false);
  expect(isFlowerPig({...p,gameRules:{...rules(),missingSuit:false},hand:[w(1),t(1),c(1)]})).toBe(false);
 });
 it('花猪不能听、自摸或点炮；打掉最后一张第三花色允许报听',()=>{
  const p={...createPlayer(0),gameRules:rules(),hand:[...ready.slice(0,-1),c(2)]};
  expect(getPlayerTingCards(p)).toEqual([]);
  expect(canPlayerHu(p,c(2))).toBe(false);
  expect(canPlayerSelfDraw({...p,hand:[...p.hand,c(2)]},c(2))).toBe(false);
  expect(getBaoTingDiscards({...p,hand:[...ready,c(9)]})).toContainEqual(c(9));
  expect(getPlayerTingCards({...p,hand:ready})).toContainEqual(t(2));
  expect(getPlayerTingCards({...p,gameRules:rules('two',['wan','tong']),hand:ready})).not.toContainEqual(t(2));
 });
 it('听牌但外来胡牌引入第三花色仍禁止',()=>{
  const p={...createPlayer(0),gameRules:rules(),hand:[w(1),t(1)],pengArea:[w(2),w(2),w(2)]};
  expect(canPlayerHu(p,c(1))).toBe(false);
 });
 it('流局逐对替换为天胡基础分，不叠加牌型；普通未听仍按查叫，净额为零',()=>{
  const ps=([0,1,2,3] as PlayerId[]).map(id=>({...createPlayer(id),gameRules:rules()}));
  ps[0].hand=[...ready.slice(0,-1),c(2)];ps[1].hand=ready;ps[2].hand=[...ready];ps[3].hand=[w(9)];
  const scoring=createScoringRules({patternScores:{tian_di_hu:40,da_dui_zi:10}});
  const result=liujuSettlement(ps,{0:true,1:true,2:true,3:false},[],scoring);
  expect(result.tingStatus[0]).toBe(false);
  expect(result.flowerPigPlayers).toEqual([0]);
  expect(result.pairResults.filter(p=>p.from===0).map(p=>p.amount)).toEqual([40,40]);
  expect(result.totals[0]).toBe(-80);
  expect(result.pairResults.filter(p=>p.from===3).every(p=>p.amount===10)).toBe(true);
  expect(Object.values(result.totals).reduce((a,b)=>a+b,0)).toBe(0);
  for(const p of ps) expect(result.scoreBreakdowns[p.id].total).toBe(result.totals[p.id]);
 });
 it('正常结算强制花猪未听，不能凭过期状态收鸡杠分',()=>{
  const ps=([0,1] as PlayerId[]).map(id=>({...createPlayer(id),gameRules:rules('two')}));
  ps[0].hand=[w(1),t(1),c(1)];ps[1].hand=ready;
  expect(getSettlementTingStatus(ps,1)[0]).toBe(false);
  const result=fullSettlement(ps,1,'zimo',undefined,['da_dui_zi'],[],{0:2,1:1,2:0,3:0},{0:3,1:0,2:0,3:0},{0:true,1:true,2:false,3:false});
  expect(result.tingStatus[0]).toBe(false);expect(result.scoreBreakdowns[0].ji).toBe(-3);expect(result.scoreBreakdowns[0].gang).toBe(-3);
  expect(result.pairResults).toHaveLength(1);expect(result.totals[2]).toBe(0);
 });
});

describe('人数和牌墙组合',()=>{
 for(const mode of ['standard','three','two'] as const) for(const suits of [['wan','tiao'],['wan','tong'],['tiao','tong'],['wan','tiao','tong']] as Suit[][]) {
  it(`${mode}/${suits.join('+')} 完整对局与不洗牌回收`,()=>{
   const engine=new GameEngine({gameRules:rules(mode,suits)});
   const pending:DecisionSnapshot[]=[];let result:SettlementResult|undefined;
   engine.on('action:request',e=>pending.push(e.snapshot));engine.on('settlement',e=>result=e.result);
   engine.start({humanSeat:1,seed:71,dealer:0});
   const n=activePlayerIds(rules(mode)).length;
   expect(engine.getContext().players).toHaveLength(n);
   expect(engine.getContext().table.wall).toHaveLength(suits.length*36-n*13-1);
   expect(engine.getPlayer(0).hand).toHaveLength(14);
   expect(engine.getChickenRules().changJiCards.every(c=>suits.includes(c.suit))).toBe(true);
   let decisions=0;
   while(!result && pending.length && decisions++<1000){
    const s=pending.shift()!;expect(s.playerId).toBeLessThan(n);expect(s.opponents).toHaveLength(n-1);
    expect(s.self.hand.every(c=>suits.includes(c.suit))).toBe(true);
    const action=s.availableActions.find(a=>a.type==='pass')??s.availableActions.find(a=>a.type==='discard')!;
    expect(engine.play(s.playerId,action).accepted).toBe(true);
   }
   expect(result).toBeDefined();expect(result!.paymentType).toBe('liuju');
   expect(result!.activePlayerIds).toHaveLength(n);
   expect(result!.pairResults.every(p=>p.from<n&&p.to<n)).toBe(true);
   expect(Object.values(result!.totals).reduce((a,b)=>a+b,0)).toBe(0);
   const wall=buildNoShuffleWall(engine.getContext(),result!);expect(wall).not.toBeNull();expect(isCompleteWall(wall!,suits)).toBe(true);
   engine.start({humanSeat:1,seed:71,dealer:0,wall:wall!});expect(engine.getContext().table.wall).toHaveLength(suits.length*36-n*13-1);
  });
 }
 for(const mode of ['two','three'] as const) for(const source of ['players','wall'] as const) it(`${mode} ${source} 原子换牌，无幽灵座位`,()=>{
  const engine=new GameEngine({gameRules:rules(mode,['wan','tong']),openingExchange:{mode:'equal',count:3,sameSuit:true,source}});
  const pending:DecisionSnapshot[]=[];let exchanged:any;
  engine.on('action:request',e=>pending.push(e.snapshot));engine.on('exchange:resolved',e=>exchanged=e);
  engine.start({humanSeat:1,seed:31,dealer:0});
  const n=engine.activePlayerIds.length;
  for(let i=0;i<n;i++) {const s=pending.shift()!;expect(s.phase).toBe('exchange');expect(engine.play(s.playerId,s.availableActions[0]).accepted).toBe(true);}
  expect(exchanged).toBeDefined();if(mode==='three')expect(exchanged.direction).not.toBe(2);
  const ctx=engine.getContext();expect(isCompleteWall([...ctx.table.wall,...ctx.players.flatMap(p=>p.hand)],['wan','tong'])).toBe(true);
 });
 it('不匹配花色的固定牌墙回退为正确牌墙',()=>{
  const engine=new GameEngine({gameRules:rules('two',['wan','tong'])});engine.start({humanSeat:1,seed:1,wall:allCards()});
  expect(engine.getContext().table.wall).toHaveLength(45);
 });
});

it('拒绝原牌墙不足的换牌组合，避免末位提交死锁',()=>{
 expect(()=>new GameEngine({gameRules:rules('three',['wan','tong']),openingExchange:{mode:'equal',count:13,sameSuit:false,source:'wall'}})).toThrow('最多可换 10 张');
 expect(()=>new GameEngine({gameRules:rules('three',['wan','tong']),openingExchange:{mode:'free',maxCount:14,sameSuit:false,source:'wall'}})).toThrow();
});
it('简要计分模式下花猪按当前天胡阶数分赔付',()=>{
 const ps=[{...createPlayer(0),gameRules:rules('two'),hand:[w(1),t(1),c(1)]},{...createPlayer(1),gameRules:rules('two'),hand:ready}];
 const scoring=createScoringRules({scoringMode:'simple'});
 const result=liujuSettlement(ps,{0:false,1:true,2:false,3:false},[],scoring);
 expect(result.pairResults[0].amount).toBe(result.flowerPigPenalty);expect(result.flowerPigPenalty).toBe(scoring.tierScores[3]);
});
