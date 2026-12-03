/// <reference path="./json5.d.ts" />

import JSON5 from 'json5';
import type { GangType, Pattern, SpecialHu } from '../types/game';
import rawDefaultScoringRules from './scoring-rules.json5';

export interface ScoringRules {
  readonly schemaVersion: 1;
  readonly patternScores: Readonly<Record<Pattern, number>>;
  readonly specialHuMultipliers: Readonly<Record<SpecialHu, number>>;
  readonly suGuaDouMultiplier: number;
  readonly ji: Readonly<{
    baseScore: number;
    jinJiMultiplier: number;
    chongFengJiMultiplier: number;
    responsibilityJiMultiplier: number;
  }>;
  readonly gangScores: Readonly<Record<GangType, number>>;
}

export interface ScoringRulesOverrides {
  patternScores?: Partial<Record<Pattern, number>>;
  specialHuMultipliers?: Partial<Record<SpecialHu, number>>;
  suGuaDouMultiplier?: number;
  ji?: Partial<ScoringRules['ji']>;
  gangScores?: Partial<Record<GangType, number>>;
}

const PATTERNS: readonly Pattern[] = [
  'normal',
  'da_dui_zi',
  'qing_yi_se',
  'qi_dui',
  'long_qi_dui',
  'tian_hu',
  'di_hu',
  'bao_ting_hu',
  'sha_bao_hu',
];

const SPECIAL_HU: readonly SpecialHu[] = [
  'qiang_gang',
  'gang_shang_hua',
  'gang_shang_pao',
  'tong_xing_zheng',
];

const GANG_TYPES: readonly GangType[] = ['ming', 'an', 'bu'];
const ROOT_KEYS = [
  'schemaVersion',
  'patternScores',
  'specialHuMultipliers',
  'suGuaDouMultiplier',
  'ji',
  'gangScores',
] as const;
const JI_KEYS = [
  'baseScore',
  'jinJiMultiplier',
  'chongFengJiMultiplier',
  'responsibilityJiMultiplier',
] as const;

function requireObject(value: unknown, path: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`${path} 必须是对象`);
  }
  return value as Record<string, unknown>;
}

function requireExactKeys(
  value: Record<string, unknown>,
  keys: readonly string[],
  path: string,
): void {
  const expected = new Set(keys);
  for (const key of keys) {
    if (!(key in value)) throw new Error(`${path}.${key} 缺失`);
  }
  for (const key of Object.keys(value)) {
    if (!expected.has(key)) throw new Error(`${path}.${key} 是未知配置项`);
  }
}

function requireScore(value: unknown, path: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new Error(`${path} 必须是大于或等于 0 的有限数字`);
  }
  return value;
}

function readScoreRecord<K extends string>(
  value: unknown,
  keys: readonly K[],
  path: string,
): Record<K, number> {
  const object = requireObject(value, path);
  requireExactKeys(object, keys, path);
  return Object.fromEntries(
    keys.map(key => [key, requireScore(object[key], `${path}.${key}`)]),
  ) as Record<K, number>;
}

function freezeScoringRules(rules: ScoringRules): ScoringRules {
  Object.freeze(rules.patternScores);
  Object.freeze(rules.specialHuMultipliers);
  Object.freeze(rules.ji);
  Object.freeze(rules.gangScores);
  return Object.freeze(rules);
}

/** 校验并冻结一份完整计分规则，配置错误会在牌局开始前明确失败。 */
export function validateScoringRules(value: unknown): ScoringRules {
  const root = requireObject(value, 'scoringRules');
  requireExactKeys(root, ROOT_KEYS, 'scoringRules');
  if (root.schemaVersion !== 1) {
    throw new Error('scoringRules.schemaVersion 当前仅支持 1');
  }

  const ji = readScoreRecord(root.ji, JI_KEYS, 'scoringRules.ji');
  return freezeScoringRules({
    schemaVersion: 1,
    patternScores: readScoreRecord(root.patternScores, PATTERNS, 'scoringRules.patternScores'),
    specialHuMultipliers: readScoreRecord(
      root.specialHuMultipliers,
      SPECIAL_HU,
      'scoringRules.specialHuMultipliers',
    ),
    suGuaDouMultiplier: requireScore(
      root.suGuaDouMultiplier,
      'scoringRules.suGuaDouMultiplier',
    ),
    ji: {
      baseScore: ji.baseScore,
      jinJiMultiplier: ji.jinJiMultiplier,
      chongFengJiMultiplier: ji.chongFengJiMultiplier,
      responsibilityJiMultiplier: ji.responsibilityJiMultiplier,
    },
    gangScores: readScoreRecord(root.gangScores, GANG_TYPES, 'scoringRules.gangScores'),
  });
}

/** 解析并校验一份 JSON5 计分规则文本。 */
export function parseScoringRulesJson5(source: string): ScoringRules {
  let parsed: unknown;
  try {
    parsed = JSON5.parse(source);
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(`计分规则 JSON5 解析失败：${detail}`);
  }
  return validateScoringRules(parsed);
}

/** 当前仓库启用的默认计分模板；编辑 scoring-rules.json5 后重新构建即可生效。 */
export const DEFAULT_SCORING_RULES = parseScoringRulesJson5(rawDefaultScoringRules);

/** 基于默认模板创建局部覆盖，适用于测试、服务端房间或嵌入式调用。 */
export function createScoringRules(overrides: ScoringRulesOverrides = {}): ScoringRules {
  return validateScoringRules({
    schemaVersion: 1,
    patternScores: {
      ...DEFAULT_SCORING_RULES.patternScores,
      ...overrides.patternScores,
    },
    specialHuMultipliers: {
      ...DEFAULT_SCORING_RULES.specialHuMultipliers,
      ...overrides.specialHuMultipliers,
    },
    suGuaDouMultiplier:
      overrides.suGuaDouMultiplier ?? DEFAULT_SCORING_RULES.suGuaDouMultiplier,
    ji: {
      ...DEFAULT_SCORING_RULES.ji,
      ...overrides.ji,
    },
    gangScores: {
      ...DEFAULT_SCORING_RULES.gangScores,
      ...overrides.gangScores,
    },
  });
}
