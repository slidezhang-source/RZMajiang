import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import GameEffectLayer from './GameEffectLayer';
import { settlementEffects as allSettlementEffects, PATTERN_TITLES, bigHandPatterns } from './settlementEffects';
import { SELECTED_EFFECTS } from './SelectedHandEffect';
import { HANDS } from './settlementRenderer';
import { shouldShowSettlement } from './settlementVisibility';
import type { SettlementResult } from '@engine/types/game';

// These cases isolate tile choreography; score-stage ordering is covered separately.
const settlementEffects = (result: SettlementResult) => allSettlementEffects(result).filter(effect => !effect.kind.startsWith('score_'));

const card = { suit: 'wan' as const, rank: 3 };
describe('胡牌特效编排', () => {
  it('单吊在本家座位播放月钩悬牌，清单吊在桌心播放玉月悬牌', () => {
    for (const [pattern, title, art, position] of [
      ['dan_diao', '单吊', '月钩悬牌', 'bottom'],
      ['qing_dan_diao', '清单吊', '玉月悬牌', 'center'],
    ] as const) {
      const html = renderToStaticMarkup(<GameEffectLayer effect={{id:21,kind:'big_hand',player:0,card,pattern}} selfPlayerId={0} onComplete={()=>{}}/>);
      expect(html).toContain(`<canvas data-selected-effect="${pattern}" aria-label="${title}"`);
      expect(html.match(/<canvas /g)).toHaveLength(1);
      expect(html.match(/data-effect-position=/g)).toHaveLength(1);
      expect(html).toContain(`data-effect-position="${position}"`);
      expect(HANDS.find(hand => hand.id === pattern)?.ideas[SELECTED_EFFECTS[pattern]]).toBe(art);
    }
  });
  it('素瓜豆在捉鸡后揭示，再展示牌分；无翻牌也先完成捉鸡', () => {
    const result = {huPlayer:0, huPlayers:[0],winningCard:card,patterns:['normal'],paymentType:'zimo',isSuGuaDou:true,flippedCard:card,fanPaiJiCards:[{suit:'wan',rank:4}]} as unknown as SettlementResult;
    expect(allSettlementEffects(result).map(e=>e.kind)).toEqual(['fan_ji','catch_ji','su_gua_dou','score_pattern','score_pattern_pair','score_ji','score_pair']);
    expect(allSettlementEffects({...result,flippedCard:undefined,fanPaiJiCards:[]}).map(e=>e.kind)).toEqual(['catch_ji','su_gua_dou','score_pattern','score_pattern_pair','score_ji','score_pair']);
    expect(allSettlementEffects({...result,isSuGuaDou:false}).some(e=>e.kind==='su_gua_dou')).toBe(false);
    expect(allSettlementEffects({...result,paymentType:'dianpao'}).some(e=>e.kind==='su_gua_dou')).toBe(false);
    expect(allSettlementEffects({...result,paymentType:'liuju',huPlayer:null}).some(e=>e.kind==='su_gua_dou')).toBe(false);
  });
  it('杀报胡从权威结算携带报听者，双方分别碎铃和夺铃', () => {
    const result = {huPlayer:1, huPlayers:[1], winningCard:card, patterns:['sha_bao_hu'], dianPaoPlayer:3} as unknown as SettlementResult;
    const effects = settlementEffects(result);
    expect(effects).toHaveLength(1);
    expect(effects[0]).toMatchObject({player:1, sourcePlayer:3, pattern:'sha_bao_hu'});
    const html = renderToStaticMarkup(<GameEffectLayer effect={{...effects[0],id:12}} selfPlayerId={3} onComplete={()=>{}}/>);
    expect(html.match(/data-effect-position=/g)).toHaveLength(2);
    expect(html).toContain('data-bell-role="shatter"');
    expect(html).toContain('data-bell-role="capture"');
    expect(html).not.toContain('铃碎 · 失守');
    expect(html).toContain('data-effect-position="bottom"');
    expect(html).toContain('data-effect-position="top"');
  });
  it('报听胡仅在胡牌者前摇响玉铃', () => {
    const html = renderToStaticMarkup(<GameEffectLayer effect={{id:13,kind:'big_hand',player:0,card,pattern:'bao_ting_hu'}} selfPlayerId={0} onComplete={()=>{}}/>);
    expect(html.match(/data-effect-position=/g)).toHaveLength(1);
    expect(html).toContain('data-bell-role="chime"');
    expect(html).not.toContain('data-bell-role="shatter"');
  });
  it('组合合并一次并保留其他大牌', () => {
    for (const [base, combined] of [
      ['dan_diao', 'qing_dan_diao'],
      ['da_dui_zi', 'qing_da_dui'], ['qi_dui', 'qing_qi_dui'],
      ['long_qi_dui', 'qing_long_qi_dui'], ['di_long', 'qing_di_long'],
    ] as const) {
      expect(bigHandPatterns(['qing_yi_se', base, base])).toEqual([combined]);
      expect(bigHandPatterns([base, 'qing_yi_se', 'sha_bao_hu'])).toEqual([combined, 'sha_bao_hu']);
      expect(bigHandPatterns([base])).toEqual([base]);
    }
  });
  it('点炮同时在两个座位播放，自摸仅在胡牌者播放', () => {
    const render = (sourcePlayer?: 0) => renderToStaticMarkup(<GameEffectLayer
      effect={{ id: 1, kind: 'hu', player: 2, card, sourcePlayer }}
      selfPlayerId={0} onComplete={() => {}} />);
    expect(render(0).match(/data-effect-position=/g)).toHaveLength(2);
    expect(render(0)).toContain('>点炮胡<');
    expect(render(0)).toContain('>放炮<');
    expect(render(0)).toContain('data-hu-choreography="discard"');
    expect(render(0)).toContain('data-hu-choreography="receive"');
    expect(render(0)).not.toContain('data-hu-choreography="zimo"');
    expect(render().match(/data-effect-position=/g)).toHaveLength(1);
    expect(render()).toContain('>自摸<');
  });
  it('支持全部大牌且多赢家按各自牌型生成，普通胡不追加大牌', () => {
    const result = {
      huPlayer: 1, huPlayers: [1, 2], winningCard: card, patterns: ['normal'],
      huDetails: { 1: { patterns: ['qing_yi_se', 'qi_dui'], winningCard: card },
        2: { patterns: ['da_dui_zi'], winningCard: card } },
    } as unknown as SettlementResult;
    expect(settlementEffects(result).map(e => [e.player, e.pattern]))
      .toEqual([[1, 'qing_qi_dui'], [2, 'da_dui_zi']]);
    expect(settlementEffects({ ...result, huPlayers: [3] })).toEqual([]);
    const patternsWithoutCanvas = ['di_long', 'shi_san_lan', 'bao_ting_hu', 'sha_bao_hu'];
    for (const pattern of Object.keys(PATTERN_TITLES) as (keyof typeof PATTERN_TITLES)[]) {
      const effect = { id: 2, kind: 'big_hand' as const, player: 1 as const, card, pattern };
      const html = renderToStaticMarkup(<GameEffectLayer effect={effect} selfPlayerId={0} onComplete={() => {}} />);
      expect(html).toContain(`aria-label="${PATTERN_TITLES[pattern]}：玩家B · 三万"`);
      if (patternsWithoutCanvas.includes(pattern)) {
        expect(html).toContain(`data-pattern="${pattern}"`);
      } else {
        expect(html).toContain(`<canvas data-selected-effect="${pattern}"`);
      }
      expect(shouldShowSettlement(true, true, [effect])).toBe(false);
    }
    expect(shouldShowSettlement(true, true, [])).toBe(true);
    expect(PATTERN_TITLES.dan_diao).toBe('单吊');
  });
  it('大牌之后才翻鸡，并识别翻牌鸡与常鸡重合的金鸡', () => {
    const result = {
      huPlayer: 1,
      huPlayers: [1],
      winningCard: card,
      patterns: ['qing_yi_se'],
      flippedCard: { suit: 'tiao', rank: 9 },
      fanPaiJiCards: [{ suit: 'tiao', rank: 1 }, { suit: 'tiao', rank: 9 }],
      changJiCards: [{ suit: 'tiao', rank: 1 }, { suit: 'tong', rank: 8 }],
    } as unknown as SettlementResult;

    const effects = settlementEffects(result);
    expect(effects.map(effect => effect.kind)).toEqual(['big_hand', 'fan_ji', 'catch_ji']);
    expect(effects[1]).toMatchObject({
      player: 1,
      card: { suit: 'tiao', rank: 9 },
      fanJiStage: 'sequence',
      relatedCards: [{ suit: 'tiao', rank: 1 }, { suit: 'tiao', rank: 9 }],
      isGold: true,
    });
    expect(effects[2]).toMatchObject({
      kind: 'catch_ji',
      relatedCards: [
        { suit: 'tiao', rank: 1 },
        { suit: 'tong', rank: 8 },
        { suit: 'tiao', rank: 9 },
      ],
      goldCards: [{ suit: 'tiao', rank: 1 }],
    });
    const html = renderToStaticMarkup(<GameEffectLayer
      effect={{ ...effects[1], id: 4 } as import('../state/gameReducer').GameEffect}
      selfPlayerId={0}
      onComplete={() => {}}
    />);
    expect(html).toContain('data-fan-ji-choreography="tile-turn"');
    expect(html).toContain('>翻牌<');
    expect(html).toContain('aria-label="九条"');
    expect(html).toContain('data-reveal-role="source"');
    expect(html.match(/data-reveal-role="chicken"/g)).toHaveLength(2);
  });
  it('海底胡或翻牌鸡规则未生效时不播放翻鸡空动画', () => {
    const base = {
      huPlayer: 0,
      huPlayers: [0],
      winningCard: card,
      patterns: ['normal'],
    } as unknown as SettlementResult;

    expect(settlementEffects(base)).toEqual([]);
    expect(settlementEffects({ ...base, flippedCard: card, fanPaiJiCards: [] })).toEqual([]);
  });
  it('关闭金鸡规则时，牌面即使重合也只播放普通翻鸡', () => {
    const effects = settlementEffects({
      huPlayer: 0,
      huPlayers: [0],
      winningCard: card,
      patterns: ['normal'],
      flippedCard: { suit: 'tiao', rank: 9 },
      fanPaiJiCards: [{ suit: 'tiao', rank: 1 }],
      changJiCards: [{ suit: 'tiao', rank: 1 }],
      jinJiEnabled: false,
    } as unknown as SettlementResult);

    expect(effects).toHaveLength(2);
    expect(effects[0]).toMatchObject({ kind: 'fan_ji', isGold: false });
    expect(effects[1]).toMatchObject({ kind: 'catch_ji', goldCards: [] });
  });
  it('报听有独立动画，动作特效只呈现动作名', () => {
    const html = renderToStaticMarkup(<GameEffectLayer
      effect={{ id: 3, kind: 'bao_ting', player: 0, card, detail: '辅助文案' }}
      selfPlayerId={0} onComplete={() => {}} />);
    expect(html).toContain('data-motion="bao_ting"');
    expect(html).toContain('>报听<');
    expect(html).not.toContain('辅助文案');
  });
});
