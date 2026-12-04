import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import GameEffectLayer from './GameEffectLayer';

const card = { suit: 'tong' as const, rank: 9 };
const kong = { id: 34, kind: 'gang', gangType: 'an', player: 1, card: { suit: 'wan', rank: 2 } } as const;

describe('杠牌与特殊胡共用牌桌坐标', () => {
  it.each([0, 1, 2] as const)('玩家 %i 看见原杠牌和单独被胡的弃牌', self => {
    const html = renderToStaticMarkup(<GameEffectLayer selfPlayerId={self} activeKong={kong}
      effect={{id: 35, kind: 'gang_shang_pao', player: 2, sourcePlayer: 1, card}} onComplete={()=>{}}/>);
    expect(html).toContain('data-art="ember-chrysanthemum"');
    expect(html.match(/aria-label="暗杠牌背"/g)).toHaveLength(3);
    expect(html.match(/aria-label="二万"/g)).toHaveLength(1);
    expect(html.match(/aria-label="九筒"/g)).toHaveLength(1);
  });

  it('抢杠胡从原碰牌和未落定的第四张开始', () => {
    const html = renderToStaticMarkup(<GameEffectLayer selfPlayerId={0}
      effect={{id: 36, kind: 'qiang_gang', player: 2, sourcePlayer: 1, card}} onComplete={()=>{}}/>);
    expect(html).toContain('data-art="jade-blade-orchid"');
    expect(html.match(/aria-label="九筒"/g)).toHaveLength(4);
    expect(html).not.toContain('data-kong-cap');
  });
});
