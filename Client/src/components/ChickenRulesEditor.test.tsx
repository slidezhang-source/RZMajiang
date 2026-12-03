import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createChickenRules, DEFAULT_CHICKEN_RULES } from '@engine/config/chicken';
import { DEFAULT_SCORING_RULES } from '@engine/config/scoring';
import ChickenRulesEditor, {
  chickenRulesOverrides,
  defaultEditableChickenRules,
} from './ChickenRulesEditor';

describe('ChickenRulesEditor', () => {
  it('展示 27 种常鸡选择和两个可选翻牌模式', () => {
    const html = renderToStaticMarkup(
      <ChickenRulesEditor
        value={defaultEditableChickenRules()}
        scoringRules={DEFAULT_SCORING_RULES}
        onChange={() => undefined}
        onScoringChange={() => undefined}
        onReset={() => undefined}
      />,
    );

    expect(html).toContain('捉鸡规则');
    expect(html).toContain('本鸡');
    expect(html).toContain('上下鸡');
    expect(html).toContain('默认取翻牌的 +1');
    expect(html).toContain('aria-label="启用常鸡"');
    expect(html).toContain('aria-label="启用翻牌鸡"');
    expect(html).toContain('aria-label="启用金鸡"');
    expect(html).toContain('aria-label="启用冲锋鸡 / 责任鸡"');
    expect(html).toContain('aria-label="常鸡分"');
    expect(html).toContain('aria-label="翻牌鸡分"');
    // 牌面与翻牌设置直接显示，无需展开或滚动查找。
    expect(html).not.toContain('<details');
    expect(html.match(/aria-pressed="true"/g)).toHaveLength(2);
    expect(html.match(/aria-pressed="false"/g)).toHaveLength(25);
  });

  it('默认表单值完整映射为引擎鸡牌规则', () => {
    const resolved = createChickenRules(chickenRulesOverrides(defaultEditableChickenRules()));
    expect(resolved).toEqual(DEFAULT_CHICKEN_RULES);
  });
});
