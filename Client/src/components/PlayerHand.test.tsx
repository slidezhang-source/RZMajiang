// @vitest-environment jsdom
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { Card } from '@engine/types/card';
import PlayerHand from './PlayerHand';
import type { TingHint } from './tingHints';

const wan1: Card = { suit: 'wan', rank: 1 };
const wan2: Card = { suit: 'wan', rank: 2 };

function renderedTiles(hand: Card[], lastDrawnIndex: number) {
  const html = renderToStaticMarkup(
    <PlayerHand
      hand={hand}
      lastDrawnIndex={lastDrawnIndex}
      canDiscard
      legalDiscards={[{ type: 'discard', card: wan1 }, { type: 'discard', card: wan2 }]}
      recommendedAction={{ type: 'discard', card: wan1 }}
      onDiscard={() => {}}
    />,
  );
  const dom = new DOMParser().parseFromString(html, 'text/html');
  expect(dom.querySelector('img[src*="/tiles/"]')).toBeNull();
  expect(dom.querySelectorAll('[data-tile-src]')).toHaveLength(hand.length);
  return html.match(/<span data-tile-src=[^>]+>/g) ?? [];
}

describe('PlayerHand AI 建议高亮', () => {
  it('只在发牌阶段标记入场动画，正常出牌阶段不会重复触发', () => {
    const props = {
      hand: [wan1, wan2], lastDrawnIndex: -1, canDiscard: false,
      legalDiscards: [], recommendedAction: null, onDiscard: () => {},
    };
    const playing = renderToStaticMarkup(<PlayerHand {...props} />);
    const dealing = renderToStaticMarkup(<PlayerHand {...props} animateDeal />);
    expect(playing).not.toContain('data-dealing-tile');
    expect(dealing.match(/data-dealing-tile="true"/g)).toHaveLength(2);
  });

  it('重复牌中只高亮匹配的刚摸牌', () => {
    const tiles = renderedTiles([wan1, wan2, wan1], 2);
    expect(tiles.filter(tile => tile.includes('data-recommended="true"'))).toHaveLength(1);
    expect(tiles[2]).toContain('data-recommended="true"');
  });

  it('同名普通候选均可出牌，只有第一张显示绿色角标', () => {
    const hint: TingHint = {
      waits: [{ card: wan2, remaining: 3, score: 3, normalDianPaoEligible: false }],
      totalRemaining: 3,
    };
    const html = renderToStaticMarkup(
      <PlayerHand
        hand={[wan1, wan2, wan1]}
        lastDrawnIndex={2}
        canDiscard
        legalDiscards={[{ type: 'discard', card: wan1 }, { type: 'discard', card: wan2 }]}
        recommendedAction={null}
        tingHints={new Map([['w1', hint]])}
        onDiscard={() => {}}
      />,
    );

    expect(html.match(/data-ting-discard="true"/g)).toHaveLength(2);
    const dom = new DOMParser().parseFromString(html, 'text/html');
    expect(dom.querySelectorAll('[data-ting-marker]')).toHaveLength(1);
    expect(dom.querySelector('[data-card-key="w1"] + [data-ting-marker]')?.getAttribute('data-best')).toBe('false');
    expect(dom.querySelectorAll('[data-card-key="w1"]')[0].nextElementSibling?.hasAttribute('data-ting-marker')).toBe(true);
    expect(dom.querySelector('[data-best-ring]')).toBeNull();
    expect(html).not.toContain('打出一万后听牌');
    expect(html).not.toContain('aria-label="听牌提示"');
  });

  it('等待报听决策时锁定并置灰所有手牌', () => {
    const html = renderToStaticMarkup(
      <PlayerHand
        hand={[wan1, wan2]}
        lastDrawnIndex={1}
        canDiscard={false}
        legalDiscards={[{ type: 'discard', card: wan1 }, { type: 'discard', card: wan2 }]}
        recommendedAction={null}
        interactionMode="locked"
        tingHints={new Map([['w1', { waits: [], totalRemaining: 0 }]])}
        onDiscard={() => {}}
      />,
    );

    expect(html).not.toContain('data-ting-marker="glow"');
    expect(html.match(/dimmed/g)).toHaveLength(2);
    expect(html).not.toContain('role="button"');
  });

  it('选择报听后只亮起并启用合法报听牌', () => {
    const hint: TingHint = {
      waits: [{ card: wan2, remaining: 3, score: 3, normalDianPaoEligible: false }],
      totalRemaining: 3,
    };
    const html = renderToStaticMarkup(
      <PlayerHand
        hand={[wan1, wan2, wan1]}
        lastDrawnIndex={2}
        canDiscard={false}
        legalDiscards={[{ type: 'discard', card: wan1 }, { type: 'discard', card: wan2 }]}
        baoTingActions={[{ type: 'bao_ting', card: wan1 }]}
        recommendedAction={null}
        interactionMode="bao_ting"
        tingHints={new Map([['w1', hint]])}
        onDiscard={() => {}}
        onBaoTing={() => {}}
      />,
    );

    expect(html.match(/data-bao-ting-candidate="true"/g)).toHaveLength(2);
    expect(html.match(/data-ting-discard="true"/g)).toHaveLength(2);
    expect(html.match(/role="button"/g)).toHaveLength(2);
    expect(html.match(/dimmed/g)).toHaveLength(1);
  });

  it('报听后的出牌回合只亮起刚摸的牌，包括手中已有同名牌时', () => {
    const hint: TingHint = {
      waits: [{ card: wan2, remaining: 3, score: 3, normalDianPaoEligible: false }],
      totalRemaining: 3,
    };
    const props = {
      hand: [wan1, wan2, wan1], lastDrawnIndex: 2, isBaoTing: true,
      legalDiscards: [{ type: 'discard' as const, card: wan1 }],
      recommendedAction: null, tingHints: new Map([['w1', hint]]), onDiscard: () => {},
    };
    const html = renderToStaticMarkup(<PlayerHand {...props} canDiscard />);
    const tiles = html.match(/<span data-tile-src=[^>]+>/g) ?? [];

    for (const tile of tiles.slice(0, 2)) {
      expect(tile).toContain('dimmed');
      expect(tile).not.toContain('role="button"');
      expect(tile).not.toContain('data-ting-discard');
    }
    expect(tiles[2]).not.toContain('dimmed');
    expect(tiles[2]).toContain('role="button"');
    expect(tiles[2]).toContain('data-ting-discard="true"');
    expect(renderToStaticMarkup(<PlayerHand {...props} canDiscard={false} />)).not.toContain('dimmed');
  });

  it('搓牌模式为每张手牌显示替换按钮并锁住原出牌交互', () => {
    const html = renderToStaticMarkup(
      <PlayerHand
        hand={[wan1, wan2]}
        lastDrawnIndex={1}
        canDiscard
        legalDiscards={[{ type: 'discard', card: wan1 }, { type: 'discard', card: wan2 }]}
        recommendedAction={null}
        debugReplaceEnabled
        onDebugReplace={() => {}}
        onDiscard={() => {}}
      />,
    );

    expect(html).toContain('aria-label="替换一万"');
    expect(html).toContain('aria-label="替换二万"');
    expect(html.match(/aria-label="替换/g)).toHaveLength(2);
    expect(html.match(/<span data-tile-src=[^>]+role="button"/g)).toBeNull();
  });
});

it('marks only legal draggable tiles and disables drag for incompatible modes', () => {
  const props = { hand: [wan1, wan2], lastDrawnIndex: 1, canDiscard: true,
    legalDiscards: [{type: 'discard' as const, card: wan1}], recommendedAction: null, onDiscard: () => {} };
  const tiles = renderToStaticMarkup(<PlayerHand {...props}/>).match(/<span data-tile-src=[^>]+>/g)!;
  expect(tiles[0]).toContain('data-drag-enabled="true"');
  expect(tiles[1]).not.toContain('data-drag-enabled');
  for (const overrides of [{interactionMode:'locked' as const}, {debugReplaceEnabled:true}, {canDiscard:false},
    {exchange:{selected:[],canToggle:()=>true,onToggle:()=>{}}}]) {
    expect(renderToStaticMarkup(<PlayerHand {...props} {...overrides}/>)).not.toContain('data-drag-enabled');
  }
});

it('TC-TINGEV-07 duplicated best tile gets one ring, bao ting stays green', () => {
  const hand = [wan1, wan2, wan1];
  const hint: TingHint = { waits: [], totalRemaining: 0 };
  const props = { hand, lastDrawnIndex: 2, canDiscard: true, bestKey: 'w1',
    legalDiscards: hand.map(card => ({ type: 'discard' as const, card })),
    baoTingActions: hand.map(card => ({ type: 'bao_ting' as const, card })),
    recommendedAction: { type: 'discard' as const, card: wan2 },
    tingHints: new Map([['w1', hint], ['w2', hint]]), onDiscard: () => {} };
  const normal = renderToStaticMarkup(<PlayerHand {...props} />);
  const dom = new DOMParser().parseFromString(normal, 'text/html');
  const copies = dom.querySelectorAll('[data-card-key="w1"]');
  expect(copies).toHaveLength(2);
  expect(copies[0].className).toContain('bestTile');
  expect(copies[0].nextElementSibling?.getAttribute('data-best')).toBe('true');
  expect(copies[1].className).not.toContain('bestTile');
  expect(copies[1].parentElement?.querySelector('[data-ting-marker], [data-best]')).toBeNull();
  expect(dom.querySelectorAll('[data-best="true"]')).toHaveLength(1);
  expect(normal.match(/data-best-ring="true"/g)).toHaveLength(1);
  const bao = renderToStaticMarkup(<PlayerHand {...props} interactionMode="bao_ting" />);
  expect(bao.match(/data-best="false"/g)).toHaveLength(2);
  expect(bao).not.toContain('data-best-ring');
});
