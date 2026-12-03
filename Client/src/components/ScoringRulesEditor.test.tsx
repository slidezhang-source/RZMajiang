import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DEFAULT_SCORING_RULES, createScoringRules } from '@engine/config/scoring';
import ScoringRulesEditor, {
  defaultEditableScoringRules,
  scoringRulesOverrides,
} from './ScoringRulesEditor';

describe('ScoringRulesEditor', () => {
  it('展示引擎支持的全部计分配置', () => {
    const html = renderToStaticMarkup(
      <ScoringRulesEditor
        value={defaultEditableScoringRules()}
        onChange={() => undefined}
      />,
    );

    expect(html).toContain('胡牌基础分');
    expect(html).toContain('特殊胡倍率');
    expect(html).toContain('杠分');
    expect(html).toContain('可选牌型');
    expect(html).toContain('aria-label="启用地龙"');
    expect(html).toContain('aria-label="小牌分"');
    expect(html).toContain('aria-label="天胡 / 地胡分"');
    expect(html).toContain('aria-label="报听胡 / 杀报胡分"');
    expect(html).not.toContain('aria-label="常鸡分"');
    expect(html).not.toContain('aria-label="翻牌鸡分"');
    expect(html).not.toContain('aria-label="冲锋鸡 / 责任鸡倍"');
    expect(html).not.toContain('普通鸡');
    expect(html).toContain('aria-label="暗杠分"');
    expect(html.match(/type="text"/g)).toHaveLength(15);
  });

  it('默认表单值完整映射为引擎计分覆盖项', () => {
    const editable = defaultEditableScoringRules();
    const resolved = createScoringRules(scoringRulesOverrides(editable));

    expect(resolved).toEqual(DEFAULT_SCORING_RULES);
  });

  it('简要模式只展示0至8阶配置并保留杠分', () => {
    const html = renderToStaticMarkup(<ScoringRulesEditor
      value={createScoringRules({ scoringMode: 'simple' })}
      onChange={() => undefined}
    />);
    expect(html).toContain('aria-pressed="true">简要模式');
    expect(html).toContain('aria-label="0阶分"');
    expect(html).toContain('aria-label="8阶分"');
    expect(html).toContain('最高按8阶封顶');
    expect(html).not.toContain('胡牌基础分');
    expect(html).not.toContain('特殊胡倍率');
    expect(html).toContain('aria-label="暗杠分"');
    expect(html.match(/type="text"/g)).toHaveLength(12);
  });
});
