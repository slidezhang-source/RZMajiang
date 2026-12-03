import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import AIStrategyControl from './AIStrategyControl';

describe('AIStrategyControl', () => {
  it('在同一组合控件内提供主动作和可切换策略', () => {
    const html = renderToStaticMarkup(
      <AIStrategyControl
        actionLabel="取消托管"
        groupLabel="托管"
        decisionConfig={{
          profile: 'conservative',
          decisionMode: 'algorithm',
          algorithmRuleSet: 'guizhou',
        }}
        onAction={() => {}}
        onDecisionConfigChange={() => {}}
        active
      />,
    );

    expect(html).toContain('role="group" aria-label="托管"');
    expect(html).toContain('aria-pressed="true">取消托管</button>');
    expect(html).toContain('aria-label="托管决策方式与策略"');
    expect(html).toContain('<optgroup label="贵州算法">');
    expect(html).toContain(
      '<option value="algorithm:guizhou:conservative:guizhou-conservative-v3" selected="">保守 V3</option>',
    );
  });
});
