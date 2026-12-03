import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import ExchangePanel from './ExchangePanel';
import ExchangeRulesEditor from './ExchangeRulesEditor';
import {cloneRuleProfile,parseRuleProfile,serializeRuleProfile,RULE_PRESETS} from '../rules/ruleProfiles';
import {resolveLegalAction,getPromptMode} from '../state/interaction';
import {gameReducer,createInitialState} from '../state/gameReducer';

describe('换牌配置与交互',()=>{
  it('同色等量上限5，自由允许零与墙递补',()=>{
    const equal=renderToStaticMarkup(<ExchangeRulesEditor value={{mode:'equal',count:5,sameSuit:true,source:'players'}} onChange={()=>{}}/>);
    expect(equal).toContain('max="5"');
    const free=renderToStaticMarkup(<ExchangeRulesEditor value={{mode:'free',maxCount:14,sameSuit:false,source:'wall'}} onChange={()=>{}}/>);
    expect(free).toContain('min="0"');expect(free).not.toContain('value="players"');
  });
  it('关闭换牌时保留完整配置布局并统一禁用置灰',()=>{
    const html=renderToStaticMarkup(<ExchangeRulesEditor book value={null} onChange={()=>{}}/>);
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('换牌模式');
    expect(html).toContain('换牌数量');
    expect(html).toContain('要求同花色');
    expect(html).toContain('换牌来源');
    expect(html.match(/disabled=""/g)?.length).toBeGreaterThanOrEqual(4);
  });
  it('规则导出升级并保留开关，旧预制依然未启用',()=>{
    const profile={...cloneRuleProfile(RULE_PRESETS[0]),openingExchange:{mode:'equal' as const,count:3,sameSuit:true,source:'players' as const}};
    const parsed=parseRuleProfile(serializeRuleProfile(profile));expect(parsed.schemaVersion).toBe(2);expect(parsed.openingExchange).toEqual(profile.openingExchange);
    expect(parseRuleProfile(serializeRuleProfile(RULE_PRESETS[0])).openingExchange).toBeUndefined();
  });
  it('同牌可以分别选择，人工动作不受代表候选限制',()=>{
    const hand=[{suit:'wan' as const,rank:1},{suit:'wan' as const,rank:1}];
    const html=renderToStaticMarkup(<ExchangePanel hand={hand} rules={{mode:'free',maxCount:2,sameSuit:true,source:'wall'}} submitted={[]} selfPlayerId={0} enabled onSubmit={()=>{}} profile="conservative"/>);
    expect(html).toContain('一万 第1张');expect(html).toContain('一万 第2张');expect(html).toContain('不换牌');
    const action={type:'exchange' as const,cards:hand};
    expect(resolveLegalAction([{type:'exchange',cards:[]}],action)).toEqual(action);
    expect(getPromptMode([action])).toBe('exchange');
  });
  it('结果动画结束前独立保留动画状态',()=>{
    const state=gameReducer(createInitialState(),{type:'EXCHANGE_RESOLVED',source:'wall',direction:null,counts:{0:1,1:0,2:3,3:2}});
    expect(state.exchangeAnimation).not.toBeNull();expect(state.waitingForHuman).toBe(false);
    expect(gameReducer(state,{type:'END_EXCHANGE_ANIMATION'}).exchangeAnimation).toBeNull();
  });
});
