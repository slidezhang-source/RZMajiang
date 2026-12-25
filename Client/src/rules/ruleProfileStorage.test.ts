import { describe, expect, it } from 'vitest';
import { GameEngine } from '@engine/engine';
import { scoringRulesOverrides } from '../components/ScoringRulesEditor';
import { DEFAULT_RULE_PRESET, RULE_PRESETS, cloneRuleProfile, resolveRuleProfileGameRules } from './ruleProfiles';
import { loadRuleProfile, RULE_PROFILE_STORAGE_KEY, saveRuleProfile } from './ruleProfileStorage';

function memoryStorage(initial?: string) {
  const values = new Map<string, string>();
  if (initial !== undefined) values.set(RULE_PROFILE_STORAGE_KEY, initial);
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    values,
  };
}

describe('规则方案浏览器持久化', () => {
  it('新字段经过方案保存、恢复和开局参数转换后仍有效', () => {
    const storage = memoryStorage();
    const scoringRules = { ...DEFAULT_RULE_PRESET.scoringRules, fixedScores: { dan_diao: 17 }, suGuaDouEnabled: false };
    const gameRules = resolveRuleProfileGameRules(DEFAULT_RULE_PRESET);
    gameRules.baoTing = false;
    gameRules.seaBottom!.range = 'last';
    expect(saveRuleProfile({ ...DEFAULT_RULE_PRESET, scoringRules, gameRules }, storage)).toBe(true);
    const saved = loadRuleProfile(storage)!;
    const engine = new GameEngine({ gameRules: saved.gameRules, scoringRules: scoringRulesOverrides(saved.scoringRules) });
    expect(engine.gameRules).toEqual(gameRules);
    expect(engine.getScoringRules()).toEqual(scoringRules);
  });

  it('保存手动关闭海底的方案后，重开新局仍关闭', () => {
    const storage = memoryStorage();
    const gameRules = resolveRuleProfileGameRules(DEFAULT_RULE_PRESET);
    expect(gameRules.seaBottom).toEqual({ multiplier: 2, mustWin: false });
    expect(saveRuleProfile({
      ...DEFAULT_RULE_PRESET,
      name: '海底关闭',
      gameRules: { ...gameRules, seaBottom: undefined },
    }, storage)).toBe(true);
    const profile = loadRuleProfile(storage)!;
    const engine = new GameEngine({ gameRules: resolveRuleProfileGameRules(profile) });
    engine.start({ seed: 15, humanSeat: 1 });
    expect(engine.getContext().table.gameRules?.seaBottom).toBeUndefined();
  });

  it('旧版见杠五方案缺省对局规则，读取后仍关闭海底且保留原存档', () => {
    const { name, scoringRules, chickenRules } = DEFAULT_RULE_PRESET;
    const legacy = JSON.stringify({ schemaVersion: 1, name, scoringRules, chickenRules });
    const storage = memoryStorage(legacy);
    const profile = loadRuleProfile(storage)!;
    expect(profile.schemaVersion).toBe(1);
    expect(profile.gameRules).toBeUndefined();
    expect(resolveRuleProfileGameRules(profile).seaBottom).toBeUndefined();
    expect(storage.getItem(RULE_PROFILE_STORAGE_KEY)).toBe(legacy);
  });

  it('保存后在下一次初始化时恢复完整规则', () => {
    const storage = memoryStorage();
    const edited = cloneRuleProfile(RULE_PRESETS[1]);

    expect(saveRuleProfile(edited, storage)).toBe(true);
    expect(loadRuleProfile(storage)).toEqual(edited);
  });

  it('再次手动保存会覆盖先前规则', () => {
    const storage = memoryStorage();
    saveRuleProfile(RULE_PRESETS[0], storage);
    saveRuleProfile(RULE_PRESETS[1], storage);

    expect(loadRuleProfile(storage)?.name).toBe('见杠五');
  });

  it('浏览器存储为空或内容损坏时交由界面恢复默认规则', () => {
    expect(loadRuleProfile(memoryStorage())).toBeNull();
    expect(loadRuleProfile(memoryStorage('{bad json'))).toBeNull();
  });

  it('浏览器拒绝写入时仍可在当前页面使用规则', () => {
    const storage = {
      getItem: () => null,
      setItem: () => { throw new Error('quota'); },
    };
    expect(saveRuleProfile(RULE_PRESETS[0], storage)).toBe(false);
  });
});
