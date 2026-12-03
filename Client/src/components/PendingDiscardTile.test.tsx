import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import PendingDiscardTile, {
  claimedDiscardEventIds,
  MIN_PENDING_DISCARD_VISIBLE_MS,
  PendingDiscardList,
  relativeTablePosition,
} from './PendingDiscardTile';

describe('PendingDiscardTile', () => {
  it('按本机座位换算弃牌玩家所在方位', () => {
    expect(relativeTablePosition(0, 0)).toBe('bottom');
    expect(relativeTablePosition(0, 1)).toBe('right');
    expect(relativeTablePosition(0, 2)).toBe('top');
    expect(relativeTablePosition(0, 3)).toBe('left');
    expect(relativeTablePosition(2, 1)).toBe('left');
  });

  it('把响应中的弃牌渲染为独立放大牌', () => {
    const html = renderToStaticMarkup(
      <PendingDiscardTile
        selfPlayerId={0}
        discard={{ playerId: 1, card: { suit: 'wan', rank: 7 }, status: 'waiting' }}
      />,
    );

    expect(html).toContain('data-pending-discard="waiting"');
    expect(html).toContain('data-player-id="1"');
    expect(html).toContain('刚打出的七万');
    expect(html).toContain('等待碰杠胡响应');
  });

  it('每张弃牌至少展示一秒，并允许多家弃牌同时存在', () => {
    expect(MIN_PENDING_DISCARD_VISIBLE_MS).toBe(1000);
    const html = renderToStaticMarkup(
      <PendingDiscardList
        selfPlayerId={0}
        discards={[
          { id: 1, shownAt: 0, playerId: 1, card: { suit: 'wan', rank: 7 }, status: 'returning' },
          { id: 2, shownAt: 500, playerId: 2, card: { suit: 'tong', rank: 9 }, status: 'waiting' },
        ]}
      />,
    );

    expect(html).toContain('data-visible-discard-count="2"');
    expect(html).toContain('data-player-id="1"');
    expect(html).toContain('data-player-id="2"');
    expect(html).toContain('刚打出的七万');
    expect(html).toContain('刚打出的九筒');
  });

  it('区分无人响应归位与被碰走，避免退场方向表达错误', () => {
    const claimed = claimedDiscardEventIds([
      { id: 1, player: 1, action: 'discard', card: { suit: 'wan', rank: 7 } },
      { id: 2, player: 2, action: 'peng', card: { suit: 'wan', rank: 7 } },
      { id: 3, player: 2, action: 'discard', card: { suit: 'tong', rank: 9 } },
      { id: 4, player: 3, action: 'draw', card: { suit: 'tiao', rank: 1 } },
    ]);

    expect([...claimed]).toEqual([1]);
  });
});
