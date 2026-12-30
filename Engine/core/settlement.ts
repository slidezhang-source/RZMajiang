import { isFlowerPig } from '../config/game';
/**
 * 结算模块 - 纯函数管道
 * RULES.md 第7节逐对结算公式
 */

import type {
  PlayerState,
  GangScoresByOpponent,
  PlayerId,
  Pattern,
  SpecialHu,
  PairSettlement,
  SettlementResult,
  SettlementPlayerCards,
  DiscardRecord,
  PlayerScoreBreakdown,
  ResponsibilityJiAdjustments,
  HuSettlementDetail,
} from '../types/game';
import { CHANG_JI, cardEq, cardSort, isChangJi, type Card } from '../types/card';
import { DEFAULT_CHICKEN_RULES, type ChickenRules } from '../config/chicken';
import {
  DEFAULT_SCORING_RULES,
  getPatternScore,
  type ScoringRules,
} from '../config/scoring';
import {
  chargeDiscards,
  getPlayerPatterns,
  calcGangScoresByOpponent,
  getPlayerTingCards,
  isPlayerTing,
  isSuGuaDou,
  calcResponsibilityJiAdjustments,
} from './rules';

type PatternScoreInput = number | Record<PlayerId, number>;
type HuPlayerInput = PlayerId | readonly PlayerId[] | null;

const PATTERN_TIERS: Readonly<Record<Pattern, number>> = {
  normal: 0,
  da_dui_zi: 1,
  qing_yi_se: 2,
  qi_dui: 2,
  dan_diao: 2,
  long_qi_dui: 3,
  di_long: 3,
  tian_hu: 3,
  di_hu: 3,
  bao_ting_hu: 2,
  shi_san_lan: 2,
  sha_bao_hu: 2,
};

const SPECIAL_HU_TIERS: Readonly<Record<SpecialHu, number>> = {
  qiang_gang: 1,
  gang_shang_hua: 1,
  gang_shang_pao: 1,
  tong_xing_zheng: 0,
};

/** 简要模式累计阶数；超过8阶按8阶封顶。 */
export function calcPatternTier(
  patterns: readonly Pattern[],
  specialHu: readonly SpecialHu[],
  suGuaDou: boolean,
): number {
  const effectivePatterns = new Set(patterns);
  if (effectivePatterns.has('dan_diao')) effectivePatterns.delete('da_dui_zi');
  if (effectivePatterns.has('long_qi_dui')) effectivePatterns.delete('qi_dui');
  if (effectivePatterns.has('di_long')) effectivePatterns.delete('dan_diao');
  if (effectivePatterns.has('tian_hu')) effectivePatterns.delete('di_hu');
  const patternTiers = [...effectivePatterns]
    .reduce((total, pattern) => total + PATTERN_TIERS[pattern], 0);
  const specialTiers = [...new Set(specialHu)]
    .reduce((total, special) => total + SPECIAL_HU_TIERS[special], 0);
  return Math.min(8, patternTiers + specialTiers + (suGuaDou ? 1 : 0));
}

interface PairScoreComponents {
  /** X 相对 Y 的净收付；正数为 X 收，负数为 X 付。 */
  pattern: number;
  ji: number;
  gang: number;
}

interface HuSettlementMetadata {
  seaBottomMultiplier?: number;
  winningCard: Card;
  flippedCard?: Card;
  fanPaiJi?: Card;
  fanPaiJiCards?: readonly Card[];
  changJiCards?: readonly Card[];
  jinJiEnabled?: boolean;
  chongFengJiEnabled?: boolean;
  isSelfDraw: boolean;
  discardRecords?: DiscardRecord[];
}

function enabledChangJiCards(chickenRules: ChickenRules): readonly Card[] {
  return chickenRules.enabled.changJi ? chickenRules.changJiCards : [];
}

/**
 * 生成结算使用的听牌状态。
 * 胡牌者已经是完成牌型，不能再用“增加一张能否胡”的听牌算法判断，必须视为听牌。
 */
export function getSettlementTingStatus(
  players: PlayerState[],
  huPlayerId: HuPlayerInput,
  scoringRules: ScoringRules = DEFAULT_SCORING_RULES,
): Record<PlayerId, boolean> {
  const huPlayers = huPlayerId === null
    ? []
    : Array.isArray(huPlayerId) ? huPlayerId : [huPlayerId];
  const status: Record<PlayerId, boolean> = { 0: false, 1: false, 2: false, 3: false };
  for (const {id} of players) {
    status[id] = !isFlowerPig(players[id]) && (huPlayers.includes(id) || isPlayerTing(players[id], scoringRules));
  }
  return status;
}

/**
 * 生成结算公开牌面，并断开与引擎可变状态的引用。
 * 点炮胡的胡牌张原本位于弃牌区，需要补入胡牌者手牌后展示。
 */
export function createSettlementPlayerCards(
  players: PlayerState[],
  claimedWinningCard?: { playerId: PlayerId; card: Card } | Array<{ playerId: PlayerId; card: Card }>,
  fanPaiJi?: Card | readonly Card[],
  discardRecords: DiscardRecord[] = [],
  changJiCards: readonly Card[] = CHANG_JI,
  chongFengJiEnabled = true,
  followChong = false,
): Record<PlayerId, SettlementPlayerCards> {
  const result = {} as Record<PlayerId, SettlementPlayerCards>;
  const claimedWinningCards = claimedWinningCard
    ? Array.isArray(claimedWinningCard) ? claimedWinningCard : [claimedWinningCard]
    : [];
  const charges = chargeDiscards(discardRecords, changJiCards, followChong);
  const fanPaiJiCards = fanPaiJi
    ? Array.isArray(fanPaiJi) ? [...fanPaiJi] : [fanPaiJi as Card]
    : [];
  for (const player of players) {
    const hand = player.hand.map(card => ({ ...card }));
    const claimed = claimedWinningCards.find(entry => entry.playerId === player.id);
    if (claimed) {
      hand.push({ ...claimed.card });
    }

    result[player.id] = {
      id: player.id,
      hand: cardSort(hand),
      pengArea: player.pengArea.map(card => ({ ...card })),
      gangArea: player.gangArea.map(entry => ({
        type: entry.type,
        cards: entry.cards.map(card => ({ ...card })),
        ...(entry.fromPlayer !== undefined ? { fromPlayer: entry.fromPlayer } : {}),
      })),
      revealedJi: discardRecords
        .filter(record => record.playerId === player.id)
        .filter(record => record.claimedBy === undefined)
        .filter(record => (
          isChangJi(record.card, changJiCards)
          || fanPaiJiCards.some(card => cardEq(record.card, card))
        ))
        .map(record => ({
          card: { ...record.card },
          isChongFengJi: chongFengJiEnabled
            && charges.has(record),
        })),
    };
  }

  return result;
}

const purePairs = [
  ['long_qi_dui', 'qing_long_qi'], ['qi_dui', 'qing_qi_dui'],
  ['dan_diao', 'qing_dan_diao'], ['da_dui_zi', 'qing_da_dui'],
] as const;

function basePatternScore(patterns: Pattern[], rules: ScoringRules): number {
  // 组合分只替换对应的两项，保留报听等其余加分。
  if (patterns.includes('qing_yi_se')) {
    for (const [pattern, key] of purePairs) {
      const points = rules.fixedScores?.[key];
      if (points !== undefined && patterns.includes(pattern)) {
        return patterns.filter(p => p !== 'qing_yi_se' && p !== pattern)
          .reduce((sum, p) => sum + getPatternScore(rules, p), points);
      }
    }
  }
  return patterns.reduce((sum, p) => sum + getPatternScore(rules, p), 0);
}

/** 特殊胡先合并固定加分，再应用倍率。海底最后单独结算。 */
export function calcPatternScore(
  patterns: Pattern[],
  specialHu: SpecialHu[],
  isSuGuaDou: boolean,
  scoringRules: ScoringRules = DEFAULT_SCORING_RULES,
): number {
  if (scoringRules.suGuaDouEnabled === false) isSuGuaDou = false;
  if (scoringRules.scoringMode === 'simple') {
    return scoringRules.tierScores[calcPatternTier(patterns, specialHu, isSuGuaDou)];
  }
  let score = basePatternScore(patterns, scoringRules);
  let multiplier = 1;
  for (const sh of specialHu) {
    const points = sh === 'tong_xing_zheng' ? undefined : scoringRules.fixedScores?.[sh];
    if (points !== undefined) score += points;
    else multiplier *= scoringRules.specialHuMultipliers[sh];
  }
  if (isSuGuaDou) {
    const points = scoringRules.fixedScores?.suGuaDou;
    if (points !== undefined) score += points;
    else multiplier *= scoringRules.suGuaDouMultiplier;
  }
  return score * multiplier;
}

export function applySeaBottom(score: number, rules: ScoringRules, multiplier?: number): number {
  if (multiplier === undefined) return score;
  const points = rules.fixedScores?.seaBottom;
  return points === undefined ? score * multiplier : score + points;
}

/**
 * 判定某玩家是否属于胡牌的牌型分支付方
 */
export function isPatternPayer(
  payerId: PlayerId,
  huPlayerId: PlayerId,
  paymentType: 'zimo' | 'dianpao' | 'liuju',
  dianPaoPlayer?: PlayerId,
): boolean {
  if (paymentType === 'zimo') {
    // 自摸：另外三家都是支付方
    return payerId !== huPlayerId;
  }
  if (paymentType === 'dianpao') {
    // 点炮：只有点炮者是支付方
    return payerId === dianPaoPlayer;
  }
  return false;
}

/**
 * 逐对结算（RULES.md 第7节公式）
 *
 * @param players 玩家状态数组
 * @param huPlayerId 胡牌者（null为流局）
 * @param paymentType 支付类型
 * @param dianPaoPlayer 点炮者
 * @param patternScore 胡牌者最终牌型分
 * @param jiScores 每人鸡分
 * @param gangScores 每人杠分
 * @param tingStatus 每人听牌状态
 */
export function settlePairs(
  players: PlayerState[],
  huPlayerId: HuPlayerInput,
  paymentType: 'zimo' | 'dianpao' | 'liuju',
  dianPaoPlayer: PlayerId | undefined,
  patternScore: PatternScoreInput,
  jiScores: Record<PlayerId, number>,
  gangScores: Record<PlayerId, number>,
  tingStatus: Record<PlayerId, boolean>,
  responsibilityJi: ResponsibilityJiAdjustments = {},
  gangByOpponent: GangScoresByOpponent = calcGangScoresByOpponent(players, gangScores),
  flowerPigPenalties: Partial<Record<PlayerId, number>> = {},
): PairSettlement[] {
  const results: PairSettlement[] = [];

  // 所有玩家两两组队结算
  const ids = players.map(p => p.id);

  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const a = ids[i];
      const b = ids[j];
      const result = settleOnePair(
        a, b,
        huPlayerId,
        paymentType,
        dianPaoPlayer,
        patternScore,
        jiScores,
        gangScores,
        tingStatus,
        responsibilityJi, gangByOpponent, flowerPigPenalties,
      );
      if (result) {
        results.push(result);
      }
    }
  }

  return results;
}

/**
 * 一对玩家之间的结算
 * 返回 from→to 的支付（单向，正数表示from付给to）
 */
function settleOnePair(
  x: PlayerId,
  y: PlayerId,
  huPlayerId: HuPlayerInput,
  paymentType: 'zimo' | 'dianpao' | 'liuju',
  dianPaoPlayer: PlayerId | undefined,
  patternScore: PatternScoreInput,
  jiScores: Record<PlayerId, number>,
  gangScores: Record<PlayerId, number>,
  tingStatus: Record<PlayerId, boolean>,
  responsibilityJi: ResponsibilityJiAdjustments,
  gangByOpponent?: GangScoresByOpponent,
  flowerPigPenalties: Partial<Record<PlayerId, number>> = {},
): PairSettlement | null {
  const components = getPairScoreComponents(
    x, y, huPlayerId, paymentType, dianPaoPlayer,
    patternScore, jiScores, gangScores, tingStatus,
    responsibilityJi, gangByOpponent, flowerPigPenalties,
  );
  const netX = components.pattern + components.ji + components.gang;
  if (netX === 0) return null;

  const from = netX > 0 ? y : x;
  const to = netX > 0 ? x : y;
  const amount = Math.abs(netX);

  return {
    from,
    to,
    amount,
    breakdown: {
      fromJi: effectiveJiScore(from, to, jiScores, responsibilityJi),
      fromGang: gangByOpponent?.[from]?.[to] ?? gangScores[from],
      toJi: effectiveJiScore(to, from, jiScores, responsibilityJi),
      toGang: gangByOpponent?.[to]?.[from] ?? gangScores[to],
      patternPay: Math.abs(components.pattern),
    },
  };
}

function scoreForPlayer(input: PatternScoreInput, playerId: PlayerId): number {
  return typeof input === 'number' ? input : input[playerId];
}

function getPairScoreComponents(
  x: PlayerId,
  y: PlayerId,
  huPlayerId: HuPlayerInput,
  paymentType: 'zimo' | 'dianpao' | 'liuju',
  dianPaoPlayer: PlayerId | undefined,
  patternScores: PatternScoreInput,
  jiScores: Record<PlayerId, number>,
  gangScores: Record<PlayerId, number>,
  tingStatus: Record<PlayerId, boolean>,
  responsibilityJi: ResponsibilityJiAdjustments,
  gangByOpponent?: GangScoresByOpponent,
  flowerPigPenalties: Partial<Record<PlayerId, number>> = {},
): PairScoreComponents {
  const xTing = tingStatus[x];
  const yTing = tingStatus[y];
  let ji = 0;
  let gang = 0;
  let pattern = 0;
  const xGang = gangByOpponent?.[x]?.[y] ?? gangScores[x];
  const yGang = gangByOpponent?.[y]?.[x] ?? gangScores[y];
  const xJi = effectiveJiScore(x, y, jiScores, responsibilityJi);
  const yJi = effectiveJiScore(y, x, jiScores, responsibilityJi);

  if (xTing && yTing) {
    ji = xJi - yJi;
    gang = xGang - yGang;
  } else if (!xTing && yTing) {
    ji = -(xJi + yJi);
    gang = -(xGang + yGang);
  } else if (xTing && !yTing) {
    ji = xJi + yJi;
    gang = xGang + yGang;
  }

  const huPlayers = huPlayerId === null
    ? []
    : Array.isArray(huPlayerId) ? huPlayerId : [huPlayerId];
  if (huPlayers.length > 0) {
    for (const winner of huPlayers) {
      if (x === winner && isPatternPayer(y, winner, paymentType, dianPaoPlayer)) {
        pattern += scoreForPlayer(patternScores, winner);
      } else if (y === winner && isPatternPayer(x, winner, paymentType, dianPaoPlayer)) {
        pattern -= scoreForPlayer(patternScores, winner);
      }
    }
  } else if (!xTing && yTing) {
    pattern = -(flowerPigPenalties[x] ?? scoreForPlayer(patternScores, y));
  } else if (xTing && !yTing) {
    pattern = flowerPigPenalties[y] ?? scoreForPlayer(patternScores, x);
  }

  return { pattern, ji, gang };
}

function effectiveJiScore(
  playerId: PlayerId,
  opponentId: PlayerId,
  jiScores: Record<PlayerId, number>,
  responsibilityJi: ResponsibilityJiAdjustments,
): number {
  return jiScores[playerId] + (responsibilityJi[playerId]?.[opponentId] ?? 0);
}

/** 计算每名玩家在牌型、鸡、杠三个维度的实际净收付。 */
export function calcPlayerScoreBreakdowns(
  huPlayerId: HuPlayerInput,
  paymentType: 'zimo' | 'dianpao' | 'liuju',
  dianPaoPlayer: PlayerId | undefined,
  patternScores: PatternScoreInput,
  jiScores: Record<PlayerId, number>,
  gangScores: Record<PlayerId, number>,
  tingStatus: Record<PlayerId, boolean>,
  responsibilityJi: ResponsibilityJiAdjustments = {},
  gangByOpponent?: GangScoresByOpponent,
  flowerPigPenalties: Partial<Record<PlayerId, number>> = {},
  activeIds: PlayerId[] = [0, 1, 2, 3],
): Record<PlayerId, PlayerScoreBreakdown> {
  const result = {} as Record<PlayerId, PlayerScoreBreakdown>;
  for (const id of [0, 1, 2, 3] as PlayerId[]) {
    result[id] = { pattern: 0, ji: 0, gang: 0, total: 0 };
  }

  const ids = activeIds;
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const x = ids[i];
      const y = ids[j];
      const components = getPairScoreComponents(
        x, y, huPlayerId, paymentType, dianPaoPlayer,
        patternScores, jiScores, gangScores, tingStatus,
        responsibilityJi, gangByOpponent, flowerPigPenalties,
      );
      result[x].pattern += components.pattern;
      result[x].ji += components.ji;
      result[x].gang += components.gang;
      result[y].pattern -= components.pattern;
      result[y].ji -= components.ji;
      result[y].gang -= components.gang;
    }
  }

  for (const id of ids) {
    result[id].total = result[id].pattern + result[id].ji + result[id].gang;
  }
  return result;
}

/**
 * 计算总分（净额，零和）
 */
export function calcTotals(
  pairResults: PairSettlement[],
): Record<PlayerId, number> {
  const totals: Record<PlayerId, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };

  for (const pr of pairResults) {
    totals[pr.from] -= pr.amount;
    totals[pr.to] += pr.amount;
  }

  return totals;
}

/**
 * 完整结算流程
 */
export function fullSettlement(
  players: PlayerState[],
  huPlayerId: PlayerId,
  paymentType: 'zimo' | 'dianpao',
  dianPaoPlayer: PlayerId | undefined,
  patterns: Pattern[],
  specialHu: SpecialHu[],
  jiScores: Record<PlayerId, number>,
  gangScores: Record<PlayerId, number>,
  tingStatus: Record<PlayerId, boolean>,
  metadata?: HuSettlementMetadata,
  scoringRules: ScoringRules = DEFAULT_SCORING_RULES,
  chickenRules: ChickenRules = DEFAULT_CHICKEN_RULES,
): SettlementResult {
  tingStatus = {...tingStatus};
  for (const p of players) if (isFlowerPig(p)) tingStatus[p.id] = false;
  const suGuaDou = scoringRules.suGuaDouEnabled !== false && isSuGuaDou(patterns, jiScores[huPlayerId], paymentType);
  const finalPatternScore = applySeaBottom(
    calcPatternScore(patterns, specialHu, suGuaDou, scoringRules), scoringRules, metadata?.seaBottomMultiplier,
  );
  const responsibilityJi = calcResponsibilityJiAdjustments(
    metadata?.discardRecords ?? [],
    metadata?.fanPaiJiCards ?? metadata?.fanPaiJi,
    scoringRules,
    chickenRules,
  );

  const gangScoresByOpponent = calcGangScoresByOpponent(players, gangScores, scoringRules);
  const pairResults = settlePairs(
    players,
    huPlayerId,
    paymentType,
    dianPaoPlayer,
    finalPatternScore,
    jiScores,
    gangScores,
    tingStatus,
    responsibilityJi, gangScoresByOpponent,
  );

  // 牌型基础分
  const patternBaseScore = calcPatternScore(patterns, [], false, scoringRules);

  const totals = calcTotals(pairResults);
  const scoreBreakdowns = calcPlayerScoreBreakdowns(
    huPlayerId, paymentType, dianPaoPlayer, finalPatternScore,
    jiScores, gangScores, tingStatus,
    responsibilityJi, gangScoresByOpponent, {}, players.map(p => p.id),
  );

  return {
    activePlayerIds: players.map(p => p.id),
    flowerPigPlayers: players.filter(p => isFlowerPig(p)).map(p => p.id),
    ...(metadata?.seaBottomMultiplier ? {seaBottomMultiplier: metadata.seaBottomMultiplier} : {}),
    huPlayer: huPlayerId,
    huPlayers: [huPlayerId],
    huDetails: {
      [huPlayerId]: {
        playerId: huPlayerId,
        patterns: [...patterns],
        specialHu: [...specialHu],
        patternScore: patternBaseScore,
        finalPatternScore,
        isSuGuaDou: suGuaDou,
        winningCard: metadata ? { ...metadata.winningCard } : undefined,
      },
    },
    patterns,
    specialHu,
    patternScore: patternBaseScore,
    finalPatternScore,
    paymentType,
    dianPaoPlayer,
    winningCard: metadata ? { ...metadata.winningCard } : undefined,
    flippedCard: metadata?.flippedCard ? { ...metadata.flippedCard } : undefined,
    fanPaiJi: metadata?.fanPaiJi ? { ...metadata.fanPaiJi } : undefined,
    fanPaiJiCards: metadata?.fanPaiJiCards?.map(card => ({ ...card })),
    changJiCards: [...(metadata?.changJiCards ?? enabledChangJiCards(chickenRules))].map(card => ({ ...card })),
    jinJiEnabled: metadata?.jinJiEnabled ?? chickenRules.enabled.jinJi,
    isSuGuaDou: suGuaDou,
    jiScores,
    gangScores,
    responsibilityJi,
    gangScoresByOpponent,
    tingStatus,
    pairResults,
    totals,
    scoreBreakdowns,
    playerCards: createSettlementPlayerCards(
      players,
      metadata && !metadata.isSelfDraw
        ? { playerId: huPlayerId, card: metadata.winningCard }
        : undefined,
      metadata?.fanPaiJiCards ?? metadata?.fanPaiJi,
      metadata?.discardRecords,
      metadata?.changJiCards ?? enabledChangJiCards(chickenRules),
      metadata?.chongFengJiEnabled ?? chickenRules.enabled.chongFengJi,
      chickenRules.enabled.changJi && chickenRules.enabled.followChong,
    ),
  };
}

export function multiHuSettlement(
  players: PlayerState[],
  winners: Array<{
    playerId: PlayerId;
    patterns: Pattern[];
    specialHu: SpecialHu[];
  }>,
  dianPaoPlayer: PlayerId,
  jiScores: Record<PlayerId, number>,
  gangScores: Record<PlayerId, number>,
  tingStatus: Record<PlayerId, boolean>,
  metadata: HuSettlementMetadata,
  scoringRules: ScoringRules = DEFAULT_SCORING_RULES,
  chickenRules: ChickenRules = DEFAULT_CHICKEN_RULES,
): SettlementResult {
  tingStatus = {...tingStatus};
  for (const p of players) if (isFlowerPig(p)) tingStatus[p.id] = false;
  if (winners.length === 0) throw new Error('一炮多响结算至少需要一名胡牌者');

  const huPlayers = winners.map(winner => winner.playerId);
  const huDetails: Partial<Record<PlayerId, HuSettlementDetail>> = {};
  const patternScores = { 0: 0, 1: 0, 2: 0, 3: 0 } as Record<PlayerId, number>;

  for (const winner of winners) {
    const patternScore = calcPatternScore(winner.patterns, [], false, scoringRules);
    const suGuaDou = scoringRules.suGuaDouEnabled !== false && isSuGuaDou(winner.patterns, jiScores[winner.playerId], 'dianpao');
    const finalPatternScore = applySeaBottom(calcPatternScore(
      winner.patterns,
      winner.specialHu,
      suGuaDou,
      scoringRules,
    ), scoringRules, metadata.seaBottomMultiplier);
    patternScores[winner.playerId] = finalPatternScore;
    huDetails[winner.playerId] = {
      playerId: winner.playerId,
      patterns: [...winner.patterns],
      specialHu: [...winner.specialHu],
      patternScore,
      finalPatternScore,
      isSuGuaDou: suGuaDou,
      winningCard: { ...metadata.winningCard },
    };
  }

  const responsibilityJi = calcResponsibilityJiAdjustments(
    metadata.discardRecords ?? [],
    metadata.fanPaiJiCards ?? metadata.fanPaiJi,
    scoringRules,
    chickenRules,
  );
  const gangScoresByOpponent = calcGangScoresByOpponent(players, gangScores, scoringRules);
  const pairResults = settlePairs(
    players,
    huPlayers,
    'dianpao',
    dianPaoPlayer,
    patternScores,
    jiScores,
    gangScores,
    tingStatus,
    responsibilityJi, gangScoresByOpponent,
  );
  const totals = calcTotals(pairResults);
  const scoreBreakdowns = calcPlayerScoreBreakdowns(
    huPlayers,
    'dianpao',
    dianPaoPlayer,
    patternScores,
    jiScores,
    gangScores,
    tingStatus,
    responsibilityJi, gangScoresByOpponent, {}, players.map(p => p.id),
  );
  const primary = huDetails[huPlayers[0]]!;

  return {
    activePlayerIds: players.map(p => p.id),
    flowerPigPlayers: players.filter(p => isFlowerPig(p)).map(p => p.id),
    ...(metadata.seaBottomMultiplier ? {seaBottomMultiplier: metadata.seaBottomMultiplier} : {}),
    huPlayer: primary.playerId,
    huPlayers,
    huDetails,
    patterns: primary.patterns,
    specialHu: primary.specialHu,
    patternScore: primary.patternScore,
    finalPatternScore: primary.finalPatternScore,
    paymentType: 'dianpao',
    dianPaoPlayer,
    winningCard: { ...metadata.winningCard },
    flippedCard: metadata.flippedCard ? { ...metadata.flippedCard } : undefined,
    fanPaiJi: metadata.fanPaiJi ? { ...metadata.fanPaiJi } : undefined,
    fanPaiJiCards: metadata.fanPaiJiCards?.map(card => ({ ...card })),
    changJiCards: [...(metadata.changJiCards ?? enabledChangJiCards(chickenRules))].map(card => ({ ...card })),
    jinJiEnabled: metadata.jinJiEnabled ?? chickenRules.enabled.jinJi,
    isSuGuaDou: primary.isSuGuaDou,
    jiScores,
    gangScores,
    responsibilityJi,
    gangScoresByOpponent,
    tingStatus,
    pairResults,
    totals,
    scoreBreakdowns,
    playerCards: createSettlementPlayerCards(
      players,
      huPlayers.map(playerId => ({ playerId, card: metadata.winningCard })),
      metadata.fanPaiJiCards ?? metadata.fanPaiJi,
      metadata.discardRecords,
      metadata.changJiCards ?? enabledChangJiCards(chickenRules),
      metadata.chongFengJiEnabled ?? chickenRules.enabled.chongFengJi,
      chickenRules.enabled.changJi && chickenRules.enabled.followChong,
    ),
  };
}

/**
 * 流局结算（查叫）
 */
export function liujuSettlement(
  players: PlayerState[],
  tingStatus: Record<PlayerId, boolean>,
  discardRecords: DiscardRecord[] = [],
  scoringRules: ScoringRules = DEFAULT_SCORING_RULES,
  chickenRules: ChickenRules = DEFAULT_CHICKEN_RULES,
): SettlementResult {
  // 花猪赔付天胡基础分，其余未听牌者沿用查叫规则。
  tingStatus = { ...tingStatus };
  const penalties: Partial<Record<PlayerId, number>> = {};
  for (const player of players) if (isFlowerPig(player)) {
    tingStatus[player.id] = false;
    penalties[player.id] = calcPatternScore(['tian_hu'], [], false, scoringRules);
  }

  const jiScores: Record<PlayerId, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };
  const gangScores: Record<PlayerId, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };
  const liujuPatternScores = {} as Record<PlayerId, number>;
  for (const {id} of players) {
    liujuPatternScores[id] = tingStatus[id]
      ? Math.max(0, ...getPlayerTingCards(players[id], scoringRules).map(card =>
        calcPatternScore(getPlayerPatterns(players[id], card, { scoringRules }), [], false, scoringRules)
      ))
      : 0;
  }

  const pairResults = settlePairs(
    players,
    null, // 流局无胡牌者
    'liuju',
    undefined,
    liujuPatternScores,
    jiScores,
    gangScores,
    tingStatus, {}, undefined, penalties,
  );

  const totals = calcTotals(pairResults);
  const scoreBreakdowns = calcPlayerScoreBreakdowns(
    null, 'liuju', undefined, liujuPatternScores,
    jiScores, gangScores, tingStatus, {}, undefined, penalties, players.map(p => p.id),
  );

  return {
    activePlayerIds: players.map(p => p.id),
    flowerPigPlayers: players.filter(p => isFlowerPig(p)).map(p => p.id),
    huPlayer: null,
    huPlayers: [],
    huDetails: {},
    patterns: [],
    specialHu: [],
    patternScore: 0,
    finalPatternScore: 0,
    paymentType: 'liuju',
    dianPaoPlayer: undefined,
    isSuGuaDou: false,
    jiScores,
    gangScores,
    liujuPatternScores,
    flowerPigPenalty: calcPatternScore(['tian_hu'], [], false, scoringRules),
    tingStatus,
    pairResults,
    totals,
    scoreBreakdowns,
    changJiCards: enabledChangJiCards(chickenRules).map(card => ({ ...card })),
    jinJiEnabled: chickenRules.enabled.jinJi,
    fanPaiJiCards: [],
    playerCards: createSettlementPlayerCards(
      players,
      undefined,
      undefined,
      discardRecords,
      enabledChangJiCards(chickenRules),
      chickenRules.enabled.chongFengJi,
      chickenRules.enabled.changJi && chickenRules.enabled.followChong,
    ),
  };
}
