import { JIAN_GANG_THREE_SCORING } from '../config/jianGangThree';
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SCORING_RULES,
  createScoringRules,
  parseScoringRulesJson5,
  validateScoringRules,
} from '../config/scoring';
import { GameEngine } from '../engine';
import {
  calcGangScore,
  calcJiScoreFull,
  calcResponsibilityJiAdjustments,
} from '../core/rules';
import { calcPatternScore, fullSettlement, liujuSettlement, multiHuSettlement } from '../core/settlement';
import { calcPatternTier } from '../core/settlement';
import { createPlayer } from '../core/table';
import type { Card } from '../types/card';
import type { GameContext, PlayerId, TableState } from '../types/game';

const w = (rank: number): Card => ({ suit: 'wan', rank });
const t = (rank: number): Card => ({ suit: 'tiao', rank });
const T = (rank: number): Card => ({ suit: 'tong', rank });

function createTable(): TableState {
  return {
    wall: [],
    discardZone: [],
    discardRecords: [],
    currentPhase: 'settlement',
    currentPlayer: 0,
    dealer: 0,
    turnCount: 1,
    tongXingZheng: new Set(),
  };
}

describe('计分规则配置', () => {
  it('组合分替换两个组成项，保留独立牌型、报听及后续加分和倍率', () => {
    const rules = createScoringRules({ fixedScores: {
      dan_diao: 17, di_long: 32, qing_dan_diao: 66, qing_qi_dui: 0, gang_shang_hua: 5,
    } });
    expect(calcPatternScore(['dan_diao'], [], false, rules)).toBe(17);
    expect(calcPatternScore(['di_long'], [], false, rules)).toBe(32);
    expect(calcPatternScore(['qing_yi_se', 'qi_dui'], [], false, rules)).toBe(0);
    expect(calcPatternScore(['dan_diao', 'qing_yi_se', 'bao_ting_hu'], [], false, rules)).toBe(86);
    expect(calcPatternScore(['normal'], ['gang_shang_hua'], true, rules)).toBe(20);
    expect(calcPatternScore(['normal'], [], true, createScoringRules({ suGuaDouEnabled: false }))).toBe(5);
    expect(Object.isFrozen(rules.fixedScores)).toBe(true);
    for (const fixedScores of [{ jinJi: -1 }, { unknown: 1 }, { di_long: NaN }, null]) {
      expect(() => validateScoringRules({ ...rules, fixedScores })).toThrow();
    }
  });

  it('一炮多响逐家结算固定海底加分', () => {
    const rules = createScoringRules({ fixedScores: { qing_qi_dui: 75, seaBottom: 8 } });
    const zero = { 0: 0, 1: 0, 2: 0, 3: 0 };
    const result = multiHuSettlement([createPlayer(0), createPlayer(1), createPlayer(2), createPlayer(3)], [
      { playerId: 1, patterns: ['qing_yi_se', 'qi_dui'], specialHu: [] },
      { playerId: 2, patterns: ['normal'], specialHu: [] },
    ], 0, zero, zero, { 0: false, 1: true, 2: true, 3: false },
    { seaBottomMultiplier: 2, winningCard: T(5), isSelfDraw: false }, rules);
    expect(result.huDetails?.[1]?.finalPatternScore).toBe(83);
    expect(result.huDetails?.[2]?.finalPatternScore).toBe(13);
    expect(Object.values(result.totals).reduce((a, b) => a + b, 0)).toBe(0);
  });

  it('固定鸡分按单张结算，责任鸡只对打出者补差', () => {
    const table = createTable();
    const players = [createPlayer(0), createPlayer(1)];
    players[0].discardHistory = [T(8)];
    table.discardRecords = [{ playerId: 0, card: T(8) }];
    const rules = createScoringRules({ fixedScores: { jinJi: 6, chongFengJi: 9 } });
    expect(calcJiScoreFull(0, { players, table }, T(8), null, [], true, undefined, rules).score).toBe(9);
    table.discardRecords = [{ playerId: 0, card: T(8), claimedBy: 1, claimType: 'peng' }];
    expect(calcResponsibilityJiAdjustments(table.discardRecords, T(8), rules)).toEqual({ 1: { 0: 3 } });
  });

  it('未单独配置时，单吊使用清一色分值，且可与清一色加算', () => {
    const rules = createScoringRules({ patternScores: { qing_yi_se: 19 } });
    expect(calcPatternScore(['dan_diao'], [], false, rules)).toBe(19);
    expect(calcPatternScore(['dan_diao', 'qing_yi_se'], [], false, rules)).toBe(38);
  });

  it('默认模板保持当前牌型、鸡、杠和倍率数值', () => {
    expect(DEFAULT_SCORING_RULES).toEqual({
      schemaVersion: 3,
      scoringMode: 'detailed',
      tierScores: [5, 15, 25, 40, 60, 100, 150, 200, 300],
      patternScores: {
        normal: 5,
        da_dui_zi: 10,
        qing_yi_se: 20,
        qi_dui: 20,
        long_qi_dui: 40,
        tian_di_hu: 40,
        bao_ting_hu: 20,
      },
      specialHuMultipliers: {
        qiang_gang: 2,
        gang_shang_hua: 2,
        gang_shang_pao: 2,
        tong_xing_zheng: 1,
      },
      suGuaDouMultiplier: 2,
      enabledPatterns: { diLong: true },
      ji: {
        changJiScore: 2,
        fanPaiJiScore: 1,
        jinJiMultiplier: 3,
        chongFengJiMultiplier: 2,
      },
      gangScores: { ming: 5, an: 10, bu: 5 },
    });
    expect(Object.isFrozen(DEFAULT_SCORING_RULES)).toBe(true);
  });

  it('地龙开关默认开启，且牌型分始终跟随龙七对', () => {
    expect(DEFAULT_SCORING_RULES.enabledPatterns.diLong).toBe(true);
    const rules = createScoringRules({
      enabledPatterns: { diLong: true },
      patternScores: { long_qi_dui: 47 },
    });
    expect(rules.enabledPatterns.diLong).toBe(true);
    expect(calcPatternScore(['di_long'], [], false, rules)).toBe(47);
  });

  it('拒绝负数、缺项和未知配置项', () => {
    expect(() => createScoringRules({ gangScores: { an: -1 } })).toThrow(
      'scoringRules.gangScores.an',
    );

    const missingNormal = structuredClone(DEFAULT_SCORING_RULES) as unknown as {
      patternScores: Record<string, number>;
    };
    delete missingNormal.patternScores.normal;
    expect(() => validateScoringRules(missingNormal)).toThrow(
      'scoringRules.patternScores.normal 缺失',
    );

    expect(() => validateScoringRules({
      ...DEFAULT_SCORING_RULES,
      typo: 1,
    })).toThrow('scoringRules.typo 是未知配置项');
  });

  it('兼容 JSON5 注释、未加引号的键和尾逗号', () => {
    const source = `{
      // JSON5 允许保留规则说明
      schemaVersion: 2,
      patternScores: ${JSON.stringify(DEFAULT_SCORING_RULES.patternScores)},
      specialHuMultipliers: ${JSON.stringify(DEFAULT_SCORING_RULES.specialHuMultipliers)},
      suGuaDouMultiplier: 2,
      enabledPatterns: ${JSON.stringify(DEFAULT_SCORING_RULES.enabledPatterns)},
      ji: ${JSON.stringify(DEFAULT_SCORING_RULES.ji)},
      gangScores: {
        ming: 7,
        an: 11,
        bu: 13,
      },
    }`;

    expect(parseScoringRulesJson5(source).gangScores).toEqual({
      ming: 7,
      an: 11,
      bu: 13,
    });
  });

  it('JSON5 语法错误会在规则校验前给出明确错误', () => {
    expect(() => parseScoringRulesJson5('{ schemaVersion:')).toThrow(
      '计分规则 JSON5 解析失败',
    );
  });

  it('旧版重复字段规则可自动迁移为合并配置', () => {
    const legacy = {
      schemaVersion: 1,
      patternScores: {
        normal: 3, da_dui_zi: 8, qing_yi_se: 13, qi_dui: 13, long_qi_dui: 26,
        tian_hu: 26, di_hu: 26, bao_ting_hu: 13, sha_bao_hu: 13,
      },
      specialHuMultipliers: DEFAULT_SCORING_RULES.specialHuMultipliers,
      suGuaDouMultiplier: 2,
      ji: { baseScore: 1, jinJiMultiplier: 3, chongFengJiMultiplier: 3, responsibilityJiMultiplier: 3 },
      gangScores: JIAN_GANG_THREE_SCORING.gangScores,
    };
    expect(validateScoringRules(legacy)).toEqual(JIAN_GANG_THREE_SCORING);
  });

  it('升级旧的 v2 规则时默认关闭地龙，避免改变已有牌局规则', () => {
    const legacyV2 = structuredClone(DEFAULT_SCORING_RULES) as unknown as Record<string, unknown>;
    legacyV2.schemaVersion = 2;
    delete legacyV2.scoringMode;
    delete legacyV2.tierScores;
    delete legacyV2.enabledPatterns;

    expect(validateScoringRules(legacyV2).enabledPatterns).toEqual({ diLong: false });
    expect(validateScoringRules(legacyV2).scoringMode).toBe('detailed');
  });

  it('简要模式按牌型和胡法叠加阶数，并在8阶封顶', () => {
    const rules = createScoringRules({ scoringMode: 'simple' });
    expect(calcPatternScore(['normal'], [], false, rules)).toBe(5);
    expect(calcPatternScore(['normal'], [], true, rules)).toBe(15);
    expect(calcPatternScore(['da_dui_zi'], [], false, rules)).toBe(15);
    expect(calcPatternScore(['qing_yi_se'], [], false, rules)).toBe(25);
    expect(calcPatternScore(['dan_diao'], [], false, rules)).toBe(25);
    expect(calcPatternTier(['dan_diao', 'da_dui_zi'], [], false)).toBe(2);
    expect(calcPatternScore(['long_qi_dui'], [], false, rules)).toBe(40);
    expect(calcPatternTier(['long_qi_dui', 'qi_dui'], [], false)).toBe(3);
    expect(calcPatternScore(['qing_yi_se', 'long_qi_dui'], [], false, rules)).toBe(100);
    expect(calcPatternScore(['normal'], ['gang_shang_hua'], false, rules)).toBe(15);
    expect(calcPatternScore(['bao_ting_hu'], [], false, rules)).toBe(25);
    expect(calcPatternTier(
      ['qing_yi_se', 'long_qi_dui', 'tian_hu', 'bao_ting_hu'],
      ['gang_shang_hua'],
      true,
    )).toBe(8);
    expect(calcPatternScore(
      ['qing_yi_se', 'long_qi_dui', 'tian_hu', 'bao_ting_hu'],
      ['gang_shang_hua'],
      true,
      rules,
    )).toBe(300);
  });

  it('阶分必须是9个严格递增的非负整数', () => {
    expect(() => createScoringRules({ tierScores: [5, 15] })).toThrow('0至8阶共9个');
    expect(() => createScoringRules({ tierScores: [5, 15, 25, 40, 60, 100, 150, 200, 200] }))
      .toThrow('必须大于7阶');
    expect(() => createScoringRules({ tierScores: [5, 15, 25, 40, 60, 100, 150, 200, 300.5] }))
      .toThrow('必须是整数');
  });

  it('简要模式流局查叫叠加报听胡阶数', () => {
    const players = [createPlayer(0), createPlayer(1), createPlayer(2), createPlayer(3)];
    players[0].hand = [
      w(1), w(1), w(1), w(2), w(3), w(4), w(4), w(5), w(6),
      w(7), w(8), w(9), w(5),
    ];
    players[0].isBaoTing = true;
    players[1].hand = [w(1), w(1)];
    players[2].hand = [w(2), w(2)];
    players[3].hand = [w(3), w(3)];
    const rules = createScoringRules({ scoringMode: 'simple' });

    const result = liujuSettlement(
      players,
      { 0: true, 1: false, 2: false, 3: false },
      [],
      rules,
    );

    // 清一色2阶 + 报听胡2阶 = 4阶，每名未听牌者赔60分。
    expect(result.totals).toEqual({ 0: 180, 1: -60, 2: -60, 3: -60 });
  });

  it('自定义牌型、特殊胡和素瓜豆倍率进入完整结算', () => {
    const players = [createPlayer(0), createPlayer(1), createPlayer(2), createPlayer(3)];
    const zeroScores: Record<PlayerId, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };
    const allTing: Record<PlayerId, boolean> = { 0: true, 1: true, 2: true, 3: true };
    const rules = createScoringRules({
      patternScores: { normal: 10 },
      specialHuMultipliers: { gang_shang_hua: 4 },
      suGuaDouMultiplier: 5,
    });

    const result = fullSettlement(
      players,
      0,
      'zimo',
      undefined,
      ['normal'],
      ['gang_shang_hua'],
      zeroScores,
      zeroScores,
      allTing,
      undefined,
      rules,
    );

    expect(result.patternScore).toBe(10);
    expect(result.isSuGuaDou).toBe(true);
    expect(result.finalPatternScore).toBe(200);
    expect(result.totals).toEqual({ 0: 600, 1: -200, 2: -200, 3: -200 });
  });

  it('自定义鸡倍率、责任鸡倍率和杠分进入各自计算链', () => {
    const rules = createScoringRules({
      ji: {
        changJiScore: 2,
        fanPaiJiScore: 7,
        jinJiMultiplier: 5,
        chongFengJiMultiplier: 4,
      },
      gangScores: { ming: 7, an: 11, bu: 13 },
    });
    const players = [createPlayer(0), createPlayer(1), createPlayer(2), createPlayer(3)];
    players[0].discardHistory = [T(8)];
    players[0].gangArea = [
      { type: 'ming', cards: [w(1), w(1), w(1), w(1)], fromPlayer: 1 },
      { type: 'an', cards: [w(2), w(2), w(2), w(2)] },
      { type: 'bu', cards: [w(3), w(3), w(3), w(3)] },
    ];
    const table = createTable();
    table.discardRecords = [{ playerId: 0, card: T(8) }];
    const context: GameContext = { players, table };

    // 金鸡基础 2×5，再叠加冲锋倍率 ×4。
    expect(calcJiScoreFull(0, context, T(8), null, [], true, undefined, rules).score)
      .toBe(40);
    players[0].discardHistory = [];
    table.discardRecords = [];
    players[0].hand = [T(7)];
    expect(calcJiScoreFull(0, context, T(7), null, [], true, undefined, rules).score)
      .toBe(7);
    players[0].hand = [];
    expect(calcGangScore(players[0], rules)).toBe(31);

    table.discardRecords = [{ playerId: 0, card: T(8), claimedBy: 1, claimType: 'peng' }];
    expect(calcResponsibilityJiAdjustments(table.discardRecords, T(8), rules)).toEqual({
      1: { 0: 30 },
    });
  });

  it('天地胡与报听杀报分别共用唯一分值', () => {
    const rules = createScoringRules({ patternScores: { tian_di_hu: 31, bao_ting_hu: 17 } });
    const players = [createPlayer(0), createPlayer(1), createPlayer(2), createPlayer(3)];
    const zeros: Record<PlayerId, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };
    const ting: Record<PlayerId, boolean> = { 0: true, 1: true, 2: true, 3: true };
    const tian = fullSettlement(players, 0, 'dianpao', 1, ['tian_hu'], [], zeros, zeros, ting, undefined, rules);
    const di = fullSettlement(players, 0, 'dianpao', 1, ['di_hu'], [], zeros, zeros, ting, undefined, rules);
    const bao = fullSettlement(players, 0, 'dianpao', 1, ['bao_ting_hu'], [], zeros, zeros, ting, undefined, rules);
    const sha = fullSettlement(players, 0, 'dianpao', 1, ['sha_bao_hu'], [], zeros, zeros, ting, undefined, rules);
    expect([tian.patternScore, di.patternScore]).toEqual([31, 31]);
    expect([bao.patternScore, sha.patternScore]).toEqual([17, 17]);
  });

  it('自定义牌型分同时应用于流局查叫', () => {
    const players = [createPlayer(0), createPlayer(1), createPlayer(2), createPlayer(3)];
    players[0].hand = [
      w(1), w(2), w(3),
      w(4), w(5), w(6),
      w(7), w(8), w(9),
      t(2), t(3), t(4),
      T(5),
    ];
    players[1].hand = [w(1), w(1)];
    players[2].hand = [w(2), w(2)];
    players[3].hand = [w(3), w(3)];
    const rules = createScoringRules({ patternScores: { normal: 17 } });

    const result = liujuSettlement(
      players,
      { 0: true, 1: false, 2: false, 3: false },
      [],
      rules,
    );

    expect(result.totals).toEqual({ 0: 51, 1: -17, 2: -17, 3: -17 });
  });

  it('GameEngine 将局部覆盖传递到真实牌局结算', () => {
    const engine = new GameEngine({
      scoringRules: {
        patternScores: { normal: 11 },
        suGuaDouMultiplier: 4,
        gangScores: { an: 12 },
      },
    });
    engine.start(0);
    const context = engine.getContext();
    engine.getPlayer(0).hand = [
      w(1), w(2), w(3),
      w(4), w(5), w(6),
      w(7), w(8), w(9),
      t(2), t(3), t(4),
      T(5), T(5),
    ];
    engine.getPlayer(1).gangArea = [{
      type: 'an',
      cards: [w(9), w(9), w(9), w(9)],
    }];
    context.table.lastDrawn = T(5);
    context.table.wall = [T(9), T(9), T(9), T(9)];
    // 本用例验证普通自摸的局部计分覆盖，不属于首次摸牌的天胡场景。
    (engine as unknown as { drawCounts: Record<PlayerId, number> }).drawCounts[0] = 2;

    let settlement: import('../types/game').SettlementResult | undefined;
    engine.on('game:over', event => {
      settlement = event.result;
    });
    (engine as unknown as {
      doSettlement: (
        huPlayerId: PlayerId,
        dianPaoPlayer: PlayerId | undefined,
        isSelfDraw: boolean,
      ) => void;
    }).doSettlement(0, undefined, true);

    expect(settlement?.patternScore).toBe(11);
    expect(settlement?.finalPatternScore).toBe(44);
    expect(settlement?.gangScores[1]).toBe(12);
  });
});
