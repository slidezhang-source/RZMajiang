import { DEFAULT_GAME_RULES, validateGameRules, validateGameExchange, type GameRules } from '@engine/config/game';
import { createChickenRules, validateChickenRules, type ChickenRules } from '@engine/config/chicken';
import { validateOpeningExchange, type OpeningExchangeRules } from '@engine/config/exchange';
import { JIAN_GANG_THREE_SCORING } from '@engine/config/jianGangThree';
import { CRAZY_CHICKEN } from '@engine/config/crazyChicken';
import { JIAN_GANG_FIVE } from '@engine/config/jianGangFive';
import { createScoringRules, validateScoringRules, type ScoringRules } from '@engine/config/scoring';

export interface RuleProfile {
  readonly schemaVersion: 1 | 2 | 3;
  readonly gameRules?: GameRules;
  readonly openingExchange?: OpeningExchangeRules | null;
  readonly name: string;
  readonly scoringRules: ScoringRules;
  readonly chickenRules: ChickenRules;
}

export interface RulePreset extends RuleProfile {
  readonly id: string;
  readonly description: string;
}

const LEGACY_PROFILE_GAME_RULES: GameRules = { ...DEFAULT_GAME_RULES, seaBottom: undefined };

/** 旧方案没有对局规则时，沿用保存时关闭海底的规则。 */
export function resolveRuleProfileGameRules(profile: Pick<RuleProfile, 'gameRules'>): GameRules {
  return validateGameRules(profile.gameRules ?? LEGACY_PROFILE_GAME_RULES);
}

function profile(name: string, scoringRules: ScoringRules, chickenRules: ChickenRules, openingExchange?: OpeningExchangeRules | null, gameRules?: GameRules): RuleProfile {
  const resolvedGameRules = resolveRuleProfileGameRules({ gameRules });
  validateGameExchange(resolvedGameRules, openingExchange);
  return {
    schemaVersion: gameRules ? 3 : openingExchange ? 2 : 1,
    ...(gameRules ? { gameRules: resolvedGameRules } : {}),
    name, scoringRules, chickenRules,
    ...(openingExchange ? { openingExchange: validateOpeningExchange(openingExchange) } : {}),
  };
}

export const DEFAULT_RULE_PRESET: RulePreset = {
  id: JIAN_GANG_FIVE.id, description: '明杠与补杠 5 分，暗杠 10 分，常鸡 2 分，开启地龙。',
  ...profile(JIAN_GANG_FIVE.name, JIAN_GANG_FIVE.scoringRules, JIAN_GANG_FIVE.chickenRules, undefined, DEFAULT_GAME_RULES),
};

export const RULE_PRESETS: readonly RulePreset[] = [
  {
    id: 'jian-gang-three', description: '明杠与补杠 3 分，暗杠 6 分；默认关闭地龙。',
    ...profile('见杠三', JIAN_GANG_THREE_SCORING, createChickenRules()),
  },
  DEFAULT_RULE_PRESET,
  {
    id: CRAZY_CHICKEN.id, description: '一至九条均为常鸡，开启本鸡和上下鸡，素瓜豆 4 倍。',
    ...profile(CRAZY_CHICKEN.name, CRAZY_CHICKEN.scoringRules, CRAZY_CHICKEN.chickenRules),
  },
];

export function cloneRuleProfile(value: RuleProfile): RuleProfile {
  return profile(
    value.name,
    createScoringRules(value.scoringRules),
    createChickenRules(value.chickenRules),
    value.openingExchange,
    value.gameRules,
  );
}

/** 仅当名称和全部规则内容都一致时，才视为内置的只读预制规则。 */
export function matchingRulePreset(value: RuleProfile): RulePreset | undefined {
  return RULE_PRESETS.find(preset => (
    preset.name === value.name
    && JSON.stringify(preset.scoringRules) === JSON.stringify(value.scoringRules)
    && JSON.stringify(preset.chickenRules) === JSON.stringify(value.chickenRules)
    && JSON.stringify(resolveRuleProfileGameRules(preset)) === JSON.stringify(resolveRuleProfileGameRules(value))
    && JSON.stringify(preset.openingExchange ?? null) === JSON.stringify(value.openingExchange ?? null)
  ));
}

export function serializeRuleProfile(value: RuleProfile): string {
  return JSON.stringify(cloneRuleProfile(value), null, 2);
}

export function parseRuleProfile(source: string): RuleProfile {
  let value: unknown;
  try { value = JSON.parse(source); } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(`规则文件解析失败：${detail}`);
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('规则文件必须是对象');
  const root = value as Record<string, unknown>;
  if (root.schemaVersion !== 1 && root.schemaVersion !== 2 && root.schemaVersion !== 3) throw new Error('规则文件版本不受支持');
  if (root.schemaVersion === 1 && root.openingExchange != null) throw new Error('换牌规则需要版本2');
  if (typeof root.name !== 'string' || !root.name.trim()) throw new Error('规则名称不能为空');
  return profile(
    root.name.trim(),
    validateScoringRules(root.scoringRules),
    validateChickenRules(root.chickenRules),
    validateOpeningExchange(root.openingExchange),
    root.gameRules === undefined ? undefined : validateGameRules(root.gameRules),
  );
}
