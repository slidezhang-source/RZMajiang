import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import PlayerMeldArea from './PlayerMeldArea';
import KongSourceArrow from './KongSourceArrow';

describe('杠牌牌桌表现', () => {
  it.each(['ming', 'an', 'bu'] as const)('%s 展示四张牌，仅暗杠遮住三张，仅明杠标记来源', type => {
    const html = renderToStaticMarkup(<PlayerMeldArea selfPlayerId={2} pengCards={[]}
      gangEntries={[{ type, fromPlayer: 0, cards: Array.from({length:4}, () => ({suit:'tong' as const,rank:8})) }]} />);
    expect(html.match(/<span data-tile-src=/g)).toHaveLength(4);
    expect(html.match(/aria-label="暗杠牌背"/g) ?? []).toHaveLength(type === 'an' ? 3 : 0);
    expect(html.match(/data-kong-source=/g) ?? []).toHaveLength(type === 'ming' ? 1 : 0);
    expect(html.match(/data-table-tile=/g)).toHaveLength(type === 'an' ? 1 : 4);
  });

  it('来源箭头随观看座位旋转', () => {
    const bottom = renderToStaticMarkup(<KongSourceArrow player={0} source={2} selfPlayerId={0}/>);
    const top = renderToStaticMarkup(<KongSourceArrow player={0} source={2} selfPlayerId={2}/>);
    expect(bottom).toContain('--arrow-angle:-90deg');
    expect(top).toContain('--arrow-angle:90deg');
  });

  it('本人暗杠的牌背与明牌都保持 0°', () => {
    const card = { suit: 'tong', rank: 8 } as const;
    const html = renderToStaticMarkup(<PlayerMeldArea selfPlayerId={2} pengCards={[]}
      gangEntries={[{ type: 'an', cards: [card, card, card, card] }]} />);
    const backs = html.match(/<span data-tile-src=[^>]*aria-label="暗杠牌背"[^>]*>/g) ?? [];
    const face = html.match(/<span data-tile-src=[^>]*aria-label="暗杠：八筒"[^>]*>/)?.[0];

    expect(backs).toHaveLength(3);
    for (const back of backs) expect(back).toContain('data-back-rotation="0"');
    expect(face).toContain('data-seat-rotation="0"');
  });
});
