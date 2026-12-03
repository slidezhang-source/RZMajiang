import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import GameStartPanel from './GameStartPanel';

describe('GameStartPanel', () => {
  it('移除座次选择，并通过单机开始按钮展开种子设置', () => {
    const html = renderToStaticMarkup(<GameStartPanel onStart={() => {}} />);

    expect(html).not.toContain('选择你的座次');
    expect(html).not.toContain('name="seat"');
    expect(html).toContain('>单机开始<');
    expect(html).toContain('aria-label="设置随机数种子"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain('id="local-game-seed"');
    expect(html).toContain('data-cover="ink"');
    expect(html).not.toContain('联机对战');
  });

  it('网页版本提供联机入口', () => {
    const html = renderToStaticMarkup(<GameStartPanel onStart={() => {}} onOnline={() => {}} />);

    expect(html).toContain('联机对战');
    expect(html).toContain('好牌，慢慢来。');
  });
});
