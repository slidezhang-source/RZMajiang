import { getPatternScore } from '@engine/config/scoring';
import { describe, expect, it } from 'vitest';
import { DEFAULT_RULE_PRESET, RULE_PRESETS, cloneRuleProfile, matchingRulePreset, parseRuleProfile, serializeRuleProfile } from './ruleProfiles';

describe('规则方案导入导出', () => {
  it('预制方案可导出并无损导入', () => {
    expect(RULE_PRESETS).toHaveLength(3);
    for (const preset of RULE_PRESETS) {
      const imported = parseRuleProfile(serializeRuleProfile(preset));
      expect(imported.name).toBe(preset.name);
      expect(imported.scoringRules).toEqual(preset.scoringRules);
      expect(imported.chickenRules).toEqual(preset.chickenRules);
    }
  });

  it('见杠五使用约定的牌型、鸡分、倍率和杠分', () => {
    const rules = RULE_PRESETS.find(preset => preset.id === 'jian-gang-five')?.scoringRules;
    expect(DEFAULT_RULE_PRESET.id).toBe('jian-gang-five');
    expect(rules?.patternScores).toEqual({
      normal: 5,
      da_dui_zi: 10,
      qing_yi_se: 20,
      qi_dui: 20,
      long_qi_dui: 40,
      tian_di_hu: 40,
      bao_ting_hu: 20,
    });
    expect(rules?.ji).toEqual({
      changJiScore: 2,
      fanPaiJiScore: 1,
      jinJiMultiplier: 3,
      chongFengJiMultiplier: 2,
    });
    expect(rules?.gangScores).toEqual({ ming: 5, an: 10, bu: 5 });
    expect(RULE_PRESETS[0].scoringRules.enabledPatterns.diLong).toBe(false);
    expect(rules?.enabledPatterns.diLong).toBe(true);
    for (const [pattern, score] of [['dan_diao', 20], ['sha_bao_hu', 20], ['tian_hu', 40], ['di_hu', 40]] as const) {
      expect(getPatternScore(rules!, pattern)).toBe(score);
    }
  });

  it('疯狂捉鸡的全部牌型、杠、鸡和特殊倍率可无损传入对局', () => {
    const preset = RULE_PRESETS.find(item => item.name === '疯狂捉鸡')!;
    const imported = parseRuleProfile(serializeRuleProfile(preset));
    expect(matchingRulePreset(imported)?.id).toBe(preset.id);
    const rules = imported.scoringRules;
    expect(rules.scoringMode).toBe('detailed');
    expect(rules.enabledPatterns.diLong).toBe(true);
    for (const [pattern, score] of [
      ['normal', 10], ['da_dui_zi', 20], ['qing_yi_se', 30], ['qi_dui', 30], ['dan_diao', 30],
      ['bao_ting_hu', 30], ['sha_bao_hu', 30], ['long_qi_dui', 60], ['di_long', 60],
      ['tian_hu', 60], ['di_hu', 60],
    ] as const) expect(getPatternScore(rules, pattern)).toBe(score);
    expect(rules.gangScores).toEqual({ ming: 10, an: 20, bu: 10 });
    expect(rules.specialHuMultipliers).toEqual({ gang_shang_hua: 2, gang_shang_pao: 2, qiang_gang: 2, tong_xing_zheng: 1 });
    expect(rules.suGuaDouMultiplier).toBe(4);
    expect(rules.ji).toEqual({ changJiScore: 1, fanPaiJiScore: 1, jinJiMultiplier: 3, chongFengJiMultiplier: 2 });
    expect(imported.chickenRules).toEqual({
      enabled: { changJi: true, fanPaiJi: true, jinJi: true, chongFengJi: true, followChong: false },
      changJiCards: Array.from({ length: 9 }, (_, i) => ({ suit: 'tiao', rank: i + 1 })),
      fanPai: { benJi: true, shangXiaJi: true },
    });
  });

  it('克隆方案后不会共享可编辑引用', () => {
    const cloned = cloneRuleProfile(RULE_PRESETS[0]);
    expect(cloned.name).toBe(RULE_PRESETS[0].name);
    expect(cloned.scoringRules).toEqual(RULE_PRESETS[0].scoringRules);
    expect(cloned.chickenRules).toEqual(RULE_PRESETS[0].chickenRules);
    expect(cloned.scoringRules).not.toBe(RULE_PRESETS[0].scoringRules);
    expect(cloned.chickenRules).not.toBe(RULE_PRESETS[0].chickenRules);
  });

  it('只把名称和内容完全一致的内置方案识别为只读预制', () => {
    expect(matchingRulePreset(cloneRuleProfile(RULE_PRESETS[0]))?.id).toBe('jian-gang-three');
    expect(matchingRulePreset({ ...cloneRuleProfile(RULE_PRESETS[0]), name: '见杠三 · 自定义' })).toBeUndefined();
    expect(matchingRulePreset({
      ...cloneRuleProfile(RULE_PRESETS[0]),
      scoringRules: {
        ...RULE_PRESETS[0].scoringRules,
        gangScores: { ...RULE_PRESETS[0].scoringRules.gangScores, ming: 99 },
      },
    })).toBeUndefined();
  });

  it('拒绝缺失鸡牌规则的文件', () => {
    expect(() => parseRuleProfile(JSON.stringify({ schemaVersion: 1, name: '坏规则' })))
      .toThrow();
  });

  it('导入旧规则文件时默认启用全部捉鸡规则', () => {
    const legacy = JSON.parse(serializeRuleProfile(RULE_PRESETS[0])) as {
      chickenRules: { enabled?: unknown };
    };
    delete legacy.chickenRules.enabled;
    expect(parseRuleProfile(JSON.stringify(legacy)).chickenRules.enabled).toEqual({
      changJi: true,
      fanPaiJi: true,
      jinJi: true,
      chongFengJi: true,
      followChong: false,
    });
  });
});
