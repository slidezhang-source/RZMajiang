/// <reference path="./json5.d.ts" />

import JSON5 from 'json5';
import type { GangType, Pattern, SpecialHu } from '../types/game';
import rawDefaultScoringRules from './scoring-rules.json5';

export type PatternScoreKey =
  | 'normal'
  | 'da_dui_zi'
  | 'qing_yi_se'
  | 'qi_dui'
  | 'long_qi_dui'
  | 'tian_di_hu'
  | 'bao_ting_hu';

export type ScoringMode = 'detailed' | 'simple';
export type TierScores = readonly [number, number, number, number, number, number, number, number, number];
export const DEFAULT_TIER_SCORES: TierScores = [5, 15, 25, 40, 60, 100, 150, 200, 300];

const FIXED_KEYS = [
  'shi_san_lan',
  'dan_diao', 'di_long', 'qing_da_dui', 'qing_dan_diao', 'qing_qi_dui', 'qing_long_qi',
  'qiang_gang', 'gang_shang_hua', 'gang_shang_pao', 'suGuaDou', 'seaBottom', 'jinJi', 'chongFengJi',
] as const;
export type FixedScores = Partial<Record<typeof FIXED_KEYS[number], number>>;

function fixedOptions(value: unknown, suGuaDouEnabled: unknown) {
  const values = value === undefined ? {} : requireObject(value, 'fixedScores');
  const fixedScores: FixedScores = {};
  for (const key of Object.keys(values)) {
    if (!FIXED_KEYS.some(k => k === key)) throw new Error('未知固定分项 ' + key);
    fixedScores[key as keyof FixedScores] = requireScore(values[key], key);
  }
  if (suGuaDouEnabled !== undefined && typeof suGuaDouEnabled !== 'boolean') {
    throw new Error('素瓜豆必须是开关');
  }
  return {
    ...(Object.keys(fixedScores).length ? { fixedScores: Object.freeze(fixedScores) } : {}),
    ...(suGuaDouEnabled === false ? { suGuaDouEnabled: false } : {}),
  };
}

export interface ScoringRules {
  readonly fixedScores?: Readonly<FixedScores>;
  readonly suGuaDouEnabled?: boolean;
  readonly schemaVersion: 3;
  readonly scoringMode: ScoringMode;
  readonly tierScores: TierScores;
  readonly patternScores: Readonly<Record<PatternScoreKey, number>>;
  readonly specialHuMultipliers: Readonly<Record<SpecialHu, number>>;
  readonly suGuaDouMultiplier: number;
  readonly enabledPatterns: Readonly<{
    /** 地龙：恰好碰一次、未杠，五对暗手单听所碰牌。 */
    diLong: boolean;
  }>;
  readonly ji: Readonly<{
    changJiScore: number;
    fanPaiJiScore: number;
    jinJiMultiplier: number;
    /** 冲锋鸡和责任鸡共用倍率。 */
    chongFengJiMultiplier: number;
  }>;
  readonly gangScores: Readonly<Record<GangType, number>>;
}

export interface ScoringRulesOverrides {
  fixedScores?: FixedScores;
  suGuaDouEnabled?: boolean;
  scoringMode?: ScoringMode;
  tierScores?: readonly number[];
  patternScores?: Partial<Record<PatternScoreKey, number>>;
  specialHuMultipliers?: Partial<Record<SpecialHu, number>>;
  suGuaDouMultiplier?: number;
  enabledPatterns?: Partial<ScoringRules['enabledPatterns']>;
  ji?: Partial<ScoringRules['ji']>;
  gangScores?: Partial<Record<GangType, number>>;
}

const PATTERN_SCORE_KEYS: readonly PatternScoreKey[] = [
  'normal', 'da_dui_zi', 'qing_yi_se', 'qi_dui', 'long_qi_dui',
  'tian_di_hu', 'bao_ting_hu',
];
const SPECIAL_HU: readonly SpecialHu[] = [
  'qiang_gang', 'gang_shang_hua', 'gang_shang_pao', 'tong_xing_zheng',
];
const GANG_TYPES: readonly GangType[] = ['ming', 'an', 'bu'];
const ROOT_KEYS = [
  'schemaVersion', 'scoringMode', 'tierScores', 'patternScores', 'specialHuMultipliers',
  'suGuaDouMultiplier', 'enabledPatterns', 'ji', 'gangScores',
] as const;
const JI_KEYS = [
  'changJiScore', 'fanPaiJiScore', 'jinJiMultiplier', 'chongFengJiMultiplier',
] as const;
const ENABLED_PATTERN_KEYS = ['diLong'] as const;

function requireObject(value: unknown, path: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(`${path} 必须是对象`);
  return value as Record<string, unknown>;
}

function requireExactKeys(value: Record<string, unknown>, keys: readonly string[], path: string): void {
  const expected = new Set(keys);
  for (const key of keys) if (!(key in value)) throw new Error(`${path}.${key} 缺失`);
  for (const key of Object.keys(value)) if (!expected.has(key)) throw new Error(`${path}.${key} 是未知配置项`);
}

function requireScore(value: unknown, path: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new Error(`${path} 必须是大于或等于 0 的有限数字`);
  }
  return value;
}

function readBooleanRecord<K extends string>(
  value: unknown,
  keys: readonly K[],
  path: string,
): Record<K, boolean> {
  const object = requireObject(value, path);
  requireExactKeys(object, keys, path);
  return Object.fromEntries(keys.map(key => {
    if (typeof object[key] !== 'boolean') throw new Error(`${path}.${key} 必须是布尔值`);
    return [key, object[key]];
  })) as Record<K, boolean>;
}

function readScoreRecord<K extends string>(value: unknown, keys: readonly K[], path: string): Record<K, number> {
  const object = requireObject(value, path);
  requireExactKeys(object, keys, path);
  return Object.fromEntries(keys.map(key => [key, requireScore(object[key], `${path}.${key}`)])) as Record<K, number>;
}

function readTierScores(value: unknown): TierScores {
  if (!Array.isArray(value) || value.length !== 9) {
    throw new Error('scoringRules.tierScores 必须包含0至8阶共9个分值');
  }
  const scores = value.map((score, tier) => {
    const parsed = requireScore(score, `scoringRules.tierScores[${tier}]`);
    if (!Number.isInteger(parsed)) throw new Error(`scoringRules.tierScores[${tier}] 必须是整数`);
    return parsed;
  });
  for (let tier = 1; tier < scores.length; tier++) {
    if (scores[tier] <= scores[tier - 1]) {
      throw new Error(`scoringRules.tierScores[${tier}] 必须大于${tier - 1}阶分值`);
    }
  }
  return scores as unknown as TierScores;
}

function freezeScoringRules(rules: ScoringRules): ScoringRules {
  Object.freeze(rules.tierScores);
  Object.freeze(rules.patternScores);
  Object.freeze(rules.specialHuMultipliers);
  Object.freeze(rules.ji);
  Object.freeze(rules.gangScores);
  Object.freeze(rules.enabledPatterns);
  return Object.freeze(rules);
}

/** 将旧版重复字段配置迁移为合并后的 v2 结构。 */
function migrateLegacyRules(value: unknown): unknown {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
  const root = value as Record<string, unknown>;
  if (root.schemaVersion === 3) return value;
  if (root.schemaVersion === 2) {
    return {
      ...root,
      schemaVersion: 3,
      scoringMode: 'detailed',
      tierScores: [...DEFAULT_TIER_SCORES],
      enabledPatterns: root.enabledPatterns ?? { diLong: false },
    };
  }
  if (root.schemaVersion !== 1) return value;
  const patterns = requireObject(root.patternScores, 'scoringRules.patternScores');
  const ji = requireObject(root.ji, 'scoringRules.ji');
  if (patterns.tian_hu !== patterns.di_hu) throw new Error('旧规则中的天胡与地胡分数不一致，请先统一');
  if (patterns.bao_ting_hu !== patterns.sha_bao_hu) throw new Error('旧规则中的报听胡与杀报胡分数不一致，请先统一');
  if (ji.chongFengJiMultiplier !== ji.responsibilityJiMultiplier) {
    throw new Error('旧规则中的冲锋鸡与责任鸡倍率不一致，请先统一');
  }
  return {
    ...root,
    schemaVersion: 3,
    scoringMode: 'detailed',
    tierScores: [...DEFAULT_TIER_SCORES],
    patternScores: {
      normal: patterns.normal,
      da_dui_zi: patterns.da_dui_zi,
      qing_yi_se: patterns.qing_yi_se,
      qi_dui: patterns.qi_dui,
      long_qi_dui: patterns.long_qi_dui,
      tian_di_hu: patterns.tian_hu,
      bao_ting_hu: patterns.bao_ting_hu,
    },
    ji: {
      changJiScore: ji.baseScore,
      fanPaiJiScore: ji.baseScore,
      jinJiMultiplier: ji.jinJiMultiplier,
      chongFengJiMultiplier: ji.chongFengJiMultiplier,
    },
    enabledPatterns: { diLong: false },
  };
}

/** 校验、迁移并冻结一份完整计分规则。 */
export function validateScoringRules(value: unknown): ScoringRules {
  const root = requireObject(migrateLegacyRules(value), 'scoringRules');
  const { fixedScores, suGuaDouEnabled, ...standard } = root;
  requireExactKeys(standard, ROOT_KEYS, 'scoringRules');
  if (root.schemaVersion !== 3) throw new Error('scoringRules.schemaVersion 当前仅支持 1、2 或 3');
  if (root.scoringMode !== 'detailed' && root.scoringMode !== 'simple') {
    throw new Error('scoringRules.scoringMode 必须是 detailed 或 simple');
  }
  const ji = readScoreRecord(root.ji, JI_KEYS, 'scoringRules.ji');
  return freezeScoringRules({
    ...fixedOptions(fixedScores, suGuaDouEnabled),
    schemaVersion: 3,
    scoringMode: root.scoringMode,
    tierScores: readTierScores(root.tierScores),
    patternScores: readScoreRecord(root.patternScores, PATTERN_SCORE_KEYS, 'scoringRules.patternScores'),
    specialHuMultipliers: readScoreRecord(root.specialHuMultipliers, SPECIAL_HU, 'scoringRules.specialHuMultipliers'),
    suGuaDouMultiplier: requireScore(root.suGuaDouMultiplier, 'scoringRules.suGuaDouMultiplier'),
    enabledPatterns: readBooleanRecord(
      root.enabledPatterns,
      ENABLED_PATTERN_KEYS,
      'scoringRules.enabledPatterns',
    ),
    ji,
    gangScores: readScoreRecord(root.gangScores, GANG_TYPES, 'scoringRules.gangScores'),
  });
}

export function parseScoringRulesJson5(source: string): ScoringRules {
  let parsed: unknown;
  try { parsed = JSON5.parse(source); } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(`计分规则 JSON5 解析失败：${detail}`);
  }
  return validateScoringRules(parsed);
}

export const DEFAULT_SCORING_RULES = parseScoringRulesJson5(rawDefaultScoringRules);

export function createScoringRules(overrides: ScoringRulesOverrides = {}): ScoringRules {
  return validateScoringRules({
    schemaVersion: 3,
    fixedScores: overrides.fixedScores,
    suGuaDouEnabled: overrides.suGuaDouEnabled,
    scoringMode: overrides.scoringMode ?? DEFAULT_SCORING_RULES.scoringMode,
    tierScores: [...(overrides.tierScores ?? DEFAULT_SCORING_RULES.tierScores)],
    patternScores: { ...DEFAULT_SCORING_RULES.patternScores, ...overrides.patternScores },
    specialHuMultipliers: { ...DEFAULT_SCORING_RULES.specialHuMultipliers, ...overrides.specialHuMultipliers },
    suGuaDouMultiplier: overrides.suGuaDouMultiplier ?? DEFAULT_SCORING_RULES.suGuaDouMultiplier,
    enabledPatterns: {
      ...DEFAULT_SCORING_RULES.enabledPatterns,
      ...overrides.enabledPatterns,
    },
    ji: { ...DEFAULT_SCORING_RULES.ji, ...overrides.ji },
    gangScores: { ...DEFAULT_SCORING_RULES.gangScores, ...overrides.gangScores },
  });
}

/** 将胡牌判型映射到合并后的规则字段。 */
export function getPatternScore(scoringRules: ScoringRules, pattern: Pattern): number {
  if (pattern === 'shi_san_lan') return scoringRules.fixedScores?.shi_san_lan ?? scoringRules.patternScores.bao_ting_hu;
  if (pattern === 'dan_diao') return scoringRules.fixedScores?.dan_diao ?? scoringRules.patternScores.qing_yi_se;
  if (pattern === 'tian_hu' || pattern === 'di_hu') return scoringRules.patternScores.tian_di_hu;
  if (pattern === 'bao_ting_hu' || pattern === 'sha_bao_hu') return scoringRules.patternScores.bao_ting_hu;
  if (pattern === 'di_long') return scoringRules.fixedScores?.di_long ?? scoringRules.patternScores.long_qi_dui;
  return scoringRules.patternScores[pattern];
}
