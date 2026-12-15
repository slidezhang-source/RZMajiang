// @vitest-environment jsdom
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import DiscardPool from './DiscardPool';
import TurnIndicator from './TurnIndicator';

describe('牌桌操作焦点', () => {
  it('以当前操作提示覆盖出牌者名称，避免响应时误导用户', () => {
    const html = renderToStaticMarkup(<TurnIndicator player={2} selfPlayerId={0} prompt="轮到你响应" />);
    expect(html).toContain('aria-label="轮到你响应"');
    expect(html).toContain('>轮到你响应</span>');
    expect(html).not.toContain('玩家C正在出牌');
  });

  it('按自己的座位显示出牌提示', () => {
    const html = renderToStaticMarkup(<TurnIndicator player={2} selfPlayerId={2} />);
    expect(html).toContain('aria-label="你正在出牌"');
  });

  it('新弃牌悬浮等待响应时，不把上一张标为最新弃牌', () => {
    const props = {
      playerId: 1 as const, position: 'right' as const, highlightLast: true,
      cards: [{ suit: 'wan' as const, rank: 1 }, { suit: 'tong' as const, rank: 2 }],
    };
    const visible = renderToStaticMarkup(<DiscardPool {...props} />);
    const dom = new DOMParser().parseFromString(visible, 'text/html');
    expect(dom.querySelector('img[src*="/tiles/"]')).toBeNull();
    expect(dom.querySelectorAll('[data-tile-src]')).toHaveLength(2);
    expect(visible).toContain('最新弃牌：二筒');
    const waiting = renderToStaticMarkup(<DiscardPool {...props} hiddenIndexes={new Set([1])} />);
    expect(waiting).toContain('弃牌：一万');
    expect(waiting).not.toContain('最新弃牌');
    expect(waiting).not.toContain('二筒');
  });
});
