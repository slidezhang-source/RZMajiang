import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { isCinematicEffect, CINEMATIC_DARKEN_MS, CINEMATIC_RESTORE_MS } from './CinematicEffect';
import GameEffectLayer from './GameEffectLayer';
import type { GameEffect } from '../state/gameReducer';

const base = {id:1, player:2 as const, card:{suit:'tong' as const,rank:8}};
describe('全屏黑场演出', () => {
  it('仅指定大牌和金鸡启用，普通清一色与其他动画不变', () => {
    for (const pattern of ['long_qi_dui','di_long','qing_da_dui','qing_qi_dui','qing_long_qi_dui','qing_di_long','qing_dan_diao','tian_hu','di_hu'] as const) {
      const effect: GameEffect = {...base,kind:'big_hand',pattern};
      expect(isCinematicEffect(effect)).toBe(true);
      const html = renderToStaticMarkup(<GameEffectLayer effect={effect} selfPlayerId={0} onComplete={()=>{}}/>);
      expect(html).toContain('data-effect-position="center"');
      expect(html).toContain('data-cinematic-phase="darken"');
      expect(html).not.toContain('data-effect-position="top"');
    }
    for (const pattern of ['qing_yi_se','dan_diao','qi_dui','da_dui_zi','bao_ting_hu','sha_bao_hu'] as const) {
      expect(isCinematicEffect({...base,kind:'big_hand',pattern})).toBe(false);
    }
    expect(isCinematicEffect({...base,kind:'fan_ji',isGold:true})).toBe(true);
    expect(isCinematicEffect({...base,kind:'fan_ji',isGold:false})).toBe(false);
    expect(CINEMATIC_RESTORE_MS).toBeGreaterThan(CINEMATIC_DARKEN_MS);
  });
});
