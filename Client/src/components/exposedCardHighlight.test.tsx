import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { Card } from '@engine/types/card';
import type { PlayerView } from '../state/gameReducer';
import DiscardPool from './DiscardPool';
import OpponentArea from './OpponentArea';
import PlayerMeldArea from './PlayerMeldArea';

const wan1: Card = { suit: 'wan', rank: 1 };
const wan2: Card = { suit: 'wan', rank: 2 };

describe('手牌悬浮关联明牌高亮', () => {
  it('弃牌区中所有同名牌都会被标记', () => {
    const html = renderToStaticMarkup(
      <DiscardPool
        playerId={0}
        cards={[wan1, wan2, wan1]}
        position="bottom"
        highlightLast={false}
        highlightCard={wan1}
      />,
    );

    expect(html.match(/data-related-highlight="true"/g)).toHaveLength(2);
  });

  it('响应窗口中暂时不在弃牌区重复显示最后一张牌', () => {
    const html = renderToStaticMarkup(
      <DiscardPool
        playerId={0}
        cards={[wan1, wan2]}
        position="bottom"
        highlightLast={false}
        hiddenIndexes={new Set([1])}
      />,
    );

    expect(html).toContain('弃牌：一万');
    expect(html).not.toContain('弃牌：二万');
    expect(html).toContain('aria-hidden="true" data-discard-hidden="true" data-discard-slot="1"');
  });

  it('其他玩家碰杠区和自己的碰杠区都会标记同名牌', () => {
    const player: PlayerView = {
      id: 2,
      name: '玩家C',
      handCount: 10,
      hand: null,
      pengCards: [wan1, wan1, wan1],
      gangEntries: [],
      discards: [],
      lastDiscard: null,
      isHuman: false,
    };
    const opponentHtml = renderToStaticMarkup(
      <OpponentArea player={player} position="top" highlightCard={wan1} />,
    );
    const humanHtml = renderToStaticMarkup(
      <PlayerMeldArea pengCards={[wan1, wan1, wan1]} gangEntries={[]} highlightCard={wan1} />,
    );

    expect(opponentHtml.match(/data-related-highlight="true"/g)).toHaveLength(3);
    expect(humanHtml.match(/data-related-highlight="true"/g)).toHaveLength(3);
  });
});
