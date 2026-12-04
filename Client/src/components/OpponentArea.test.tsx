// @vitest-environment jsdom
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { PlayerView } from '../state/gameReducer';
import OpponentArea from './OpponentArea';

describe('OpponentArea', () => {
  it.each([
    ['top', '180'],
    ['left', '90'],
    ['right', '-90'],
  ] as const)('%s 的手牌和暗杠牌背与同座位明牌朝向一致', (position, rotation) => {
    const card = { suit: 'tong', rank: 8 } as const;
    const player: PlayerView = {
      id: 2, name: '玩家C', handCount: 1, hand: [{ suit: 'wan', rank: 3 }], pengCards: [],
      gangEntries: [{ type: 'an', cards: [card, card, card, card] }],
      discards: [], lastDiscard: null, isHuman: false,
    };
    const hidden = renderToStaticMarkup(<OpponentArea player={player} position={position} />);
    const revealed = renderToStaticMarkup(<OpponentArea player={player} position={position} revealHand />);
    const dom = new DOMParser().parseFromString(hidden, 'text/html');
    expect(dom.querySelector('img[src*="/tiles/"]')).toBeNull();
    expect(dom.querySelectorAll('[data-tile-src]')).toHaveLength(5);
    const handBack = hidden.match(/<span data-tile-src=[^>]*aria-label="手牌背面"[^>]*>/)?.[0];
    const handFace = revealed.match(/<span data-tile-src=[^>]*aria-label="玩家C手牌：三万"[^>]*>/)?.[0];
    const kongBacks = hidden.match(/<span data-tile-src=[^>]*aria-label="暗杠牌背"[^>]*>/g) ?? [];
    const kongFace = hidden.match(/<span data-tile-src=[^>]*aria-label="暗杠：八筒"[^>]*>/)?.[0];

    expect(handBack).toContain(`data-back-rotation="${rotation}"`);
    expect(handFace).toContain(`data-seat-rotation="${rotation}"`);
    expect(kongBacks).toHaveLength(3);
    for (const back of kongBacks) expect(back).toContain(`data-back-rotation="${rotation}"`);
    expect(kongFace).toContain(`data-seat-rotation="${rotation}"`);
  });

  it('公开报听后常驻标识，而不公开实际听的牌', () => {
    const player: PlayerView = { id: 2, name: '玩家C', handCount: 13, hand: null, pengCards: [], gangEntries: [], discards: [], lastDiscard: null, isHuman: false, isBaoTing: true };
    const html = renderToStaticMarkup(<OpponentArea player={player} position="top" />);
    expect(html).toContain('aria-label="玩家C已报听"');
    expect(html).toContain('>报听</span>');
    expect(html.match(/aria-label="手牌背面"/g)).toHaveLength(13);
  });
  it('只在发牌阶段标记牌背入场动画', () => {
    const player: PlayerView = {
      id: 1, name: '玩家B', handCount: 2, hand: null, pengCards: [], gangEntries: [],
      discards: [], lastDiscard: null, isHuman: false,
    };
    const playing = renderToStaticMarkup(<OpponentArea player={player} position="top" />);
    const dealing = renderToStaticMarkup(<OpponentArea player={player} position="top" animateDeal />);
    expect(playing).not.toContain('data-dealing-tile');
    expect(dealing.match(/data-dealing-tile="true"/g)).toHaveLength(2);
  });

  it('暗杠只亮出一张牌，另外三张显示牌背', () => {
    const player: PlayerView = {
      id: 2,
      name: '玩家C',
      handCount: 9,
      hand: null,
      pengCards: [],
      gangEntries: [{
        type: 'an',
        cards: Array.from({ length: 4 }, () => ({ suit: 'tong' as const, rank: 8 })),
      }],
      discards: [],
      lastDiscard: null,
      isHuman: false,
    };

    const html = renderToStaticMarkup(<OpponentArea player={player} position="top" />);

    expect(html).toContain('aria-label="暗杠：八筒"');
    expect(html.match(/<span data-tile-src=[^>]*aria-label="暗杠：八筒"/g)).toHaveLength(1);
    expect(html.match(/aria-label="暗杠牌背"/g)).toHaveLength(3);
    expect(html.match(/data-tile-src="\/tiles\/mahjong_tiles\/8tong.png"/g)).toHaveLength(1);
  });

  it('结算后用明牌替换手牌背面', () => {
    const player: PlayerView = {
      id: 1,
      name: '玩家B',
      handCount: 2,
      hand: [
        { suit: 'wan', rank: 3 },
        { suit: 'tiao', rank: 2 },
      ],
      pengCards: [],
      gangEntries: [],
      discards: [],
      lastDiscard: null,
      isHuman: false,
    };

    const html = renderToStaticMarkup(<OpponentArea player={player} position="right" revealHand />);

    expect(html).toContain('aria-label="玩家B手牌：三万"');
    expect(html).toContain('aria-label="玩家B手牌：二条"');
    expect(html).not.toContain('手牌背面');
    expect(html).not.toContain('/back.png');
  });

  it('把手牌与碰杠区放进同一牌架，并标记碰杠区供各座位按玩家视角定位', () => {
    const player: PlayerView = {
      id: 2,
      name: '玩家C',
      handCount: 10,
      hand: null,
      pengCards: Array.from({ length: 3 }, () => ({ suit: 'wan' as const, rank: 3 })),
      gangEntries: [],
      discards: [],
      lastDiscard: null,
      isHuman: false,
    };

    const html = renderToStaticMarkup(<OpponentArea player={player} position="left" />);

    expect(html).toContain('aria-label="玩家C碰杠区"');
    expect(html).toContain('data-zone="hand"');
    expect(html).toContain('data-zone="meld"');
    expect(html.match(/handTileSlot/g)).toHaveLength(10);
    expect(html.match(/meldTileSlot/g)).toHaveLength(3);
    expect(html.indexOf('handBacks')).toBeLessThan(html.indexOf('玩家C碰杠区'));
  });
});
