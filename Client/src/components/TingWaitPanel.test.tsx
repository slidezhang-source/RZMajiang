import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import TingWaitPanel from './TingWaitPanel';
import TingStatusHint from './TingStatusHint';

describe('TingWaitPanel', () => {
  it('展示听张、余牌、牌型和自己的鸡杠底分', () => {
    const html = renderToStaticMarkup(
      <TingWaitPanel
        label="当前听牌"
        hint={{
          waits: [{ card: { suit: 'wan', rank: 5 }, remaining: 2, score: 13, normalDianPaoEligible: true, patterns: ['qing_yi_se', 'bao_ting_hu'] }],
          totalRemaining: 2, jiScore: 4, gangScore: 6, baoTing: 'declared',
        }}
      />,
    );

    expect(html).toContain('aria-label="当前听牌"');
    expect(html).toContain('听张：五万');
    expect(html).toMatch(/剩 <b class="[^"]+">2<\/b><\/div><div><b class="[^"]+">13<\/b> 分<\/div><div[^>]+><span>清一色/);
    expect(html).toContain('<span>鸡</span><b>4</b>');
    expect(html).toContain('<span>杠</span><b>6</b>');
    expect(html).not.toContain('>五万<');
    expect(html).not.toContain('>当前听牌<');
    expect(html).not.toContain('不含未翻出的翻牌鸡');
    expect(html).toContain('10<small>分');
    expect(html).toContain('清一色');
    expect(html).toContain('>报听</span>');
    expect(html).not.toContain('可点炮胡');
    expect(html).not.toContain('仅自摸');
    expect(html).not.toContain('小牌点炮');
    expect(html).not.toContain('种 ·');
  });
});

describe('手牌悬停听牌面板', () => {
  it('报听选择预览明确标为报听后', () => {
    const html = renderToStaticMarkup(<TingWaitPanel hint={{ waits: [], totalRemaining: 0, baoTing: 'preview', jiScore: 3, gangScore: 6 }} />);
    expect(html).toContain('9<small>分');
    const preview = renderToStaticMarkup(<TingWaitPanel hint={{
      waits: [{ card: { suit: 'wan', rank: 5 }, remaining: 2, score: 13, normalDianPaoEligible: true, patterns: ['bao_ting_hu'] }],
      totalRemaining: 2, baoTing: 'preview',
    }} />);
    expect(preview).toContain('>报听后</span>');
    expect(preview).not.toContain('>报听</span>');
  });
  const hint = { waits: [{ card: { suit: 'wan' as const, rank: 5 }, remaining: 2, score: 13, normalDianPaoEligible: true }], totalRemaining: 2 };
  it('未听牌时也能在公共提示位置显示弃牌后的听口', () => {
    const html = renderToStaticMarkup(<TingStatusHint hoverHint={hint} hoverLabel="打出一万后听牌" open={false} onToggle={() => {}} />);
    expect(html).toContain('aria-label="打出一万后听牌"');
    expect(html).toContain('听张：五万');
    expect(html).not.toContain('<button');
  });
  it('移开候选牌后不显示悬停面板，保留当前听牌按钮', () => {
    const html = renderToStaticMarkup(<TingStatusHint hint={hint} open={false} onToggle={() => {}} />);
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain('role="tooltip"');
  });
});
