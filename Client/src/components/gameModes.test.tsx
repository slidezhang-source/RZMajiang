import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {validateGameRules} from '@engine/config/game';
import {createPlayer} from '@engine/core/table';
import {liujuSettlement} from '@engine/core/settlement';
import {createScoringRules} from '@engine/config/scoring';
import type {Card} from '@engine/types/card';
import GameRulesEditor from './GameRulesEditor';
import {tableSeatIndex} from './TableSeats';
import {getCurrentTingHint,getDiscardTingHints} from './tingHints';
import {patternTransfers,chickenTransfers} from './settlementScoreTimeline';
import {settlementScoreSummary} from './settlementScoreSummary';
import SettlementModal from './SettlementModal';
import {gameReducer,createInitialState} from '../state/gameReducer';
import {RULE_PRESETS,parseRuleProfile,serializeRuleProfile,matchingRulePreset} from '../rules/ruleProfiles';
const w=(rank:number):Card=>({suit:'wan',rank});const t=(rank:number):Card=>({suit:'tiao',rank});const c=(rank:number):Card=>({suit:'tong',rank});
const ready=[w(1),w(1),w(1),w(2),w(2),w(2),w(3),w(3),w(3),t(1),t(1),t(1),t(2)];
const rules={...validateGameRules(),mode:'two' as const,missingSuit:true};
describe('新对局规则客户端',()=>{
 it('规则文件往返保留完整配置，旧预制不误匹配新模式',()=>{
  const profile={...RULE_PRESETS[0],gameRules:rules};const parsed=parseRuleProfile(serializeRuleProfile(profile));
  expect(parsed.gameRules).toEqual(rules);expect(parsed.schemaVersion).toBe(3);expect(matchingRulePreset(parsed)).toBeUndefined();
  expect(parseRuleProfile(serializeRuleProfile(RULE_PRESETS[0])).gameRules).toBeUndefined();
 });
 it('规则控件显示人数、缺一门、72张，已选两花色不可继续减少',()=>{
  const html=renderToStaticMarkup(<GameRulesEditor value={{...rules,allowedSuits:['wan','tong']}} onChange={()=>{}}/>);
  expect(html).toContain('二丁拐');expect(html).toContain('缺一门');expect(html).toContain('72');expect(html.match(/<input[^>]+disabled=""[^>]+checked=""/g)).toHaveLength(2);
 });
 it('二人对坐、三人左右、任意本家旋转一致',()=>{
  expect(tableSeatIndex([0,1],0,1)).toBe(2);expect(tableSeatIndex([0,1],1,0)).toBe(2);
  expect(tableSeatIndex([0,1,2],0,1)).toBe(1);expect(tableSeatIndex([0,1,2],0,2)).toBe(3);
  expect(tableSeatIndex([0,1,2],2,0)).toBe(1);expect(tableSeatIndex([0,1,2],2,1)).toBe(3);
 });
 it('发牌时只创建本局座位并保存规则',()=>{
  const state=gameReducer(createInitialState(),{type:'BEGIN_DEAL',dealer:0,wallSize:72,gameRules:rules});
  expect(state.players.map(p=>p.id)).toEqual([0,1]);expect(state.gameRules).toEqual(rules);
 });
 it('听牌提示遵循花猪限制，弃掉第三花色才可提示',()=>{
  expect(getCurrentTingHint([...ready.slice(0,-1),c(2)],0,[],null,{gameRules:rules})).toBeNull();
  expect(getDiscardTingHints([...ready,c(9)],0,[],{gameRules:rules}).has('T9')).toBe(true);
  expect(getCurrentTingHint(ready,0,[],null,{gameRules:rules})?.waits).toContainEqual(expect.objectContaining({card:t(2)}));
 });
 it('结算动画与详情使用同一花猪逐对金额且不出现空席',()=>{
  const ps=[{...createPlayer(0),gameRules:rules,hand:[...ready.slice(0,-1),c(2)]},{...createPlayer(1),gameRules:rules,hand:ready}];
  const result=liujuSettlement(ps,{0:false,1:true,2:false,3:false},[],createScoringRules({patternScores:{tian_di_hu:40}}));
  expect(patternTransfers(result,0)).toEqual([expect.objectContaining({from:0,to:1,amount:40})]);
  expect(chickenTransfers(result)).toHaveLength(1);
  expect(settlementScoreSummary(result,0,'pattern').uniform).toBe(-40);
  const html=renderToStaticMarkup(<SettlementModal result={result} onNewGame={()=>{}} onViewTable={()=>{}}/>);
  expect(html).toContain('花猪');expect(html).not.toContain('玩家C');expect(html).not.toContain('玩家D');
 });
});
