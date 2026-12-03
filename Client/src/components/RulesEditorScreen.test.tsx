import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DEFAULT_RULE_PRESET, RULE_PRESETS } from '../rules/ruleProfiles';
import RulesEditorScreen from './RulesEditorScreen';

describe('RulesEditorScreen', () => {
  it('默认模板勾选海底捞月，倍率为 2，海底必胡未勾选', () => {
    const html = renderToStaticMarkup(<RulesEditorScreen profile={DEFAULT_RULE_PRESET}
      onSave={() => undefined} onClose={() => undefined} />);
    expect(DEFAULT_RULE_PRESET.schemaVersion).toBe(3);
    expect(html).toMatch(/<strong>海底捞月<\/strong><input[^>]*checked=""/);
    expect(html).toMatch(/海底倍率<input type="number"[^>]*value="2"/);
    expect(html).toContain('海底必胡<input type="checkbox"/></label>');
  });

  it.each(RULE_PRESETS.filter(preset => preset !== DEFAULT_RULE_PRESET))('$name 预制仍关闭海底捞月', preset => {
    const html = renderToStaticMarkup(<RulesEditorScreen profile={preset}
      onSave={() => undefined} onClose={() => undefined} />);
    expect(preset.gameRules).toBeUndefined();
    expect(html).toContain('<strong>海底捞月</strong><input type="checkbox"/></label>');
  });

  it('提供预设、导入导出和完整规则入口', () => {
    const html = renderToStaticMarkup(<RulesEditorScreen
      profile={RULE_PRESETS[0]}
      onSave={() => undefined}
      onClose={() => undefined}
    />);
    expect(html).toContain('预制规则');
    expect(html).toContain('见杠三');
    expect(html).toContain('见杠五');
    expect(html).not.toContain('本鸡玩法');
    expect(html).toContain('>导入<');
    expect(html).toContain('>导出<');
    expect(html).toContain('aria-label="计分规则"');
    expect(html).toContain('aria-label="捉鸡规则"');
    expect(html).toContain('复制为自定义规则');
    expect(html).toContain('使用此预制规则');
    expect(html).toContain('<fieldset');
    expect(html).toContain('disabled=""');
  });

  it('复制后的自定义规则可以编辑且不会显示预制规则锁定提示', () => {
    const custom = { ...RULE_PRESETS[0], name: '我的见杠三' };
    const html = renderToStaticMarkup(<RulesEditorScreen
      profile={custom}
      onSave={() => undefined}
      onClose={() => undefined}
    />);

    expect(html).not.toContain('>复制为自定义规则</button>');
    expect(html).not.toMatch(/<fieldset[^>]*disabled=""/);
    expect(html).not.toMatch(/<button[^>]*disabled=""[^>]*>保存规则<\/button>/);
    expect(html).toContain('保存规则');
  });

  it('默认展示对局章节，其他章节保留各自的编辑控件', () => {
    const html = renderToStaticMarkup(<RulesEditorScreen
      profile={{ ...RULE_PRESETS[0], name: '自定义规则' }}
      onSave={() => undefined}
      onClose={() => undefined}
    />);

    expect(html).toContain('aria-current="page">对局规则');
    expect(html.match(/<div hidden=""/g)).toHaveLength(3);
    expect(html.match(/为常鸡"/g)).toHaveLength(27);
    expect(html.match(/>详细模式<\/button>/g)).toHaveLength(1);
    expect(html.match(/>简要模式<\/button>/g)).toHaveLength(1);
    expect(html.match(/aria-label="启用地龙"/g)).toHaveLength(1);
    const scoringSection = html.match(/<section[^>]*aria-label="计分规则"[^>]*>([\s\S]*?)<\/section>/)?.[1];
    expect(scoringSection).toContain('牌型分模式');
    expect(scoringSection).toContain('可选牌型');
    expect(scoringSection).toContain('aria-label="启用地龙"');
    expect(html).toContain('aria-label="启用开局换牌"');
    expect(html).toContain('aria-label="冲锋鸡 / 责任鸡倍"');
  });
});
