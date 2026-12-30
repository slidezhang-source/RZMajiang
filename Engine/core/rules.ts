import { seaBottomActive, isFlowerPig, isAllowedCard } from '../config/game';
/**
 * 规则引擎 - 纯函数集合
 * 所有判定函数不持有状态，输入→输出
 */

import { type Card, type Suit, cardEq, cardSort, cardsToCountMap, cardKey, isChangJi } from '../types/card';
import { DEFAULT_CHICKEN_RULES, type ChickenRules } from '../config/chicken';
import type { Action } from '../types/action';
import {defaultExchangeCards} from '../config/exchange';
import type {
  PlayerState,
  TableState,
  GameContext,
  Pattern,
  SpecialHu,
  DiscardRecord,
  ResponsibilityJiAdjustments,
  GangScoresByOpponent,
  PlayerId,
} from '../types/game';
import {
  DEFAULT_SCORING_RULES,
  type ScoringRules,
} from '../config/scoring';

// ============================================================
// 胡牌判定
// ============================================================

/**
 * 判断手牌+新牌是否可胡
 * @param hand 手牌（13张）
 * @param newCard 新摸/别人打的牌
 */
export function canHu(hand: Card[], newCard: Card): boolean {
  const all = cardSort([...hand, newCard]);
  return isValidHuCards(all, 0);
}

function fixedMeldCount(player: PlayerState): number {
  return Math.floor(player.pengArea.length / 3) + player.gangArea.length;
}

/** 判断玩家能否用一张外来牌胡牌，包含已经碰杠的固定面子。 */
export function canPlayerHu(
  player: PlayerState,
  newCard: Card,
  scoringRules: Pick<ScoringRules, 'enabledPatterns'> = DEFAULT_SCORING_RULES,
): boolean {
  if (isFlowerPig(player, newCard) || !isAllowedCard(player, newCard)) return false;
  if (player.shiSanLanWait) return cardEq(player.shiSanLanWait, newCard);
  return canHuWithFixedMelds(player.hand, newCard, fixedMeldCount(player))
    || isDiLong(player, newCard, false, scoringRules);
}

/**
 * 判断玩家是否自摸。摸牌已经存在于排序后的手牌中，因此按牌面删除一张，
 * 不能假定它仍位于数组末尾。
 */
export function canPlayerSelfDraw(
  player: PlayerState,
  drawnCard: Card,
  scoringRules: Pick<ScoringRules, 'enabledPatterns'> = DEFAULT_SCORING_RULES,
): boolean {
  if (isFlowerPig(player) || !isAllowedCard(player, drawnCard)) return false;
  const drawnIndex = player.hand.findIndex(card => cardEq(card, drawnCard));
  if (drawnIndex < 0) return false;
  if (player.shiSanLanWait) return cardEq(player.shiSanLanWait, drawnCard);
  const handBeforeDraw = [
    ...player.hand.slice(0, drawnIndex),
    ...player.hand.slice(drawnIndex + 1),
  ];
  return canHuWithFixedMelds(handBeforeDraw, drawnCard, fixedMeldCount(player))
    || isDiLong({ ...player, hand: handBeforeDraw }, drawnCard, false, scoringRules);
}

function canHuWithFixedMelds(
  hand: Card[],
  newCard: Card,
  meldCount: number,
): boolean {
  return isValidHuCards(cardSort([...hand, newCard]), meldCount);
}

/**
 * 判断14张牌是否构成合法胡牌
 * 支持：标准（4面子+1将）、七对
 */
export function isValidHu14(cards: Card[]): boolean {
  return isValidHuCards(cards, 0);
}

function isValidHuCards(cards: Card[], meldCount: number): boolean {
  if (!Number.isInteger(meldCount) || meldCount < 0 || meldCount > 4) return false;
  const concealedMeldCount = 4 - meldCount;
  if (cards.length !== concealedMeldCount * 3 + 2) return false;

  // 先试七对
  if (meldCount === 0 && isQiDui(cards)) return true;

  // 标准：未公开的面子+1将
  return canFormMeldHand(cards, concealedMeldCount);
}

/** 七对判定：14张牌，7组对子 */
export function isQiDui(cards: Card[]): boolean {
  if (cards.length !== 14) return false;
  const countMap = cardsToCountMap(cards);
  for (const count of countMap.values()) {
    if (count !== 2 && count !== 4) return false; // 龙七对有4张的
  }
  // 验证：所有count是偶数，且总对子数=7
  let pairCount = 0;
  for (const count of countMap.values()) {
    pairCount += Math.floor(count / 2);
  }
  return pairCount === 7;
}

/** 龙七对判定：七对中有一组四张（等价于一个牌出现4次） */
export function isLongQiDui(cards: Card[]): boolean {
  if (!isQiDui(cards)) return false;
  const countMap = cardsToCountMap(cards);
  for (const count of countMap.values()) {
    if (count === 4) return true;
  }
  return false;
}

/**
 * 标准胡牌判定：拆成4面子+1将
 * 递归从手牌中移除面子或将对
 */
function canFormMeldHand(cards: Card[], meldCount: number): boolean {
  const countMap = cardsToCountMap(cards);
  for (const [key, count] of countMap) {
    if (count >= 2) {
      const tryMap = new Map(countMap);
      tryMap.set(key, count - 2);
      if (tryMap.get(key) === 0) tryMap.delete(key);
      if (canFormMeldsRec(tryMap, meldCount)) return true;
    }
  }
  return false;
}

function canFormMeldsRec(countMap: Map<string, number>, remaining: number): boolean {
  if (remaining === 0) {
    // 所有牌都拆完了
    return countMap.size === 0;
  }

  // 找到第一张最小的牌
  const keys = [...countMap.keys()].sort();
  if (keys.length === 0) return false;

  const firstKey = keys[0];
  const card = keyToCard(firstKey);
  if (!card) return false;

  // 尝试刻子
  const kCount = countMap.get(firstKey)!;
  if (kCount >= 3) {
    const tryMap = new Map(countMap);
    tryMap.set(firstKey, kCount - 3);
    if (tryMap.get(firstKey) === 0) tryMap.delete(firstKey);
    if (canFormMeldsRec(tryMap, remaining - 1)) return true;
  }

  // 尝试顺子（仅万/条/筒，且rank 1-7才能作为起点）
  if (card.rank <= 7) {
    const k2 = cardKey({ suit: card.suit, rank: card.rank + 1 });
    const k3 = cardKey({ suit: card.suit, rank: card.rank + 2 });
    const c2 = countMap.get(k2) ?? 0;
    const c3 = countMap.get(k3) ?? 0;
    if (c2 >= 1 && c3 >= 1) {
      const tryMap = new Map(countMap);
      tryMap.set(firstKey, kCount - 1);
      if (tryMap.get(firstKey) === 0) tryMap.delete(firstKey);
      tryMap.set(k2, c2 - 1);
      if (tryMap.get(k2) === 0) tryMap.delete(k2);
      tryMap.set(k3, c3 - 1);
      if (tryMap.get(k3) === 0) tryMap.delete(k3);
      if (canFormMeldsRec(tryMap, remaining - 1)) return true;
    }
  }

  return false;
}

export function keyToCard(key: string): Card | null {
  const m = key.match(/^([wtT])(\d+)$/);
  if (!m) return null;
  const suitMap: Record<string, Suit> = { w: 'wan', t: 'tiao', T: 'tong' };
  return { suit: suitMap[m[1]], rank: parseInt(m[2]) };
}

// ============================================================
// 牌型判定
// ============================================================

/** 牌型基础分 */
export const PATTERN_SCORE = DEFAULT_SCORING_RULES.patternScores;

/**
 * 获取胡牌包含的所有牌型
 */
export function getPatterns(
  context: GameContext,
  huPlayerId: number,
  huCard: Card,
  options?: {
    handIncludesHuCard?: boolean;
    dianPaoPlayer?: PlayerState['id'];
    scoringRules?: Pick<ScoringRules, 'enabledPatterns'>;
  },
): Pattern[] {
  const patterns = getPlayerPatterns(context.players[huPlayerId], huCard, options);
  if (
    options?.dianPaoPlayer !== undefined
    && context.players[options.dianPaoPlayer]?.isBaoTing
  ) {
    return [...patterns.filter(pattern => pattern !== 'normal'), 'sha_bao_hu'];
  }
  return patterns;
}

/** 获取指定玩家用某张牌胡牌时成立的牌型。 */
export function getPlayerPatterns(
  player: PlayerState,
  huCard: Card,
  options?: {
    handIncludesHuCard?: boolean;
    scoringRules?: Pick<ScoringRules, 'enabledPatterns'>;
  },
): Pattern[] {
  const concealedCards = options?.handIncludesHuCard
    ? cardSort([...player.hand])
    : cardSort([...player.hand, huCard]);
  const meldCount = fixedMeldCount(player);
  const allCards = cardSort([
    ...concealedCards,
    ...player.pengArea,
    ...player.gangArea.flatMap(entry => entry.cards),
  ]);
  const patterns: Pattern[] = [];

  // 大牌判定
  const danDiao = isDanDiao(concealedCards, meldCount);
  if (danDiao) {
    patterns.push('dan_diao');
  } else if (isDaDuiZi(concealedCards, meldCount)) {
    // 单吊与大对子在结构上可能同时成立，但规则约定只计单吊。
    patterns.push('da_dui_zi');
  }
  if (isQingYiSe(allCards)) patterns.push('qing_yi_se');
  if (meldCount === 0 && isLongQiDui(concealedCards)) {
    patterns.push('long_qi_dui');
    // 龙七对不计七对
  } else if (meldCount === 0 && isQiDui(concealedCards)) {
    patterns.push('qi_dui');
  }
  if (isDiLong(
    player,
    huCard,
    options?.handIncludesHuCard === true,
    options?.scoringRules ?? DEFAULT_SCORING_RULES,
  )) {
    patterns.push('di_long');
  }

  // 报听胡 / 杀报胡（由context中信息判定）
  if (player.isBaoTing) {
    patterns.push(player.shiSanLanWait ? 'shi_san_lan' : 'bao_ting_hu');
  }

  // 天胡 / 地胡（由外部在context中设置标记）
  // 这里通过牌型判定无法区分，由调用方在patterns中预置

  // 如果没有大牌，就是小牌
  if (patterns.length === 0) {
    patterns.push('normal');
  }

  return patterns;
}

/** 单吊（全求人）：四组面子均已碰/杠，手中单张等同牌胡成将。 */
function isDanDiao(cards: Card[], meldCount: number): boolean {
  return meldCount === 4
    && cards.length === 2
    && cardEq(cards[0], cards[1]);
}

/** 大对子：全是刻子（含杠）和将 */
function isDaDuiZi(cards: Card[], meldCount = 0): boolean {
  if (!isValidHuCards(cards, meldCount)) return false;
  // 排除七对
  if (meldCount === 0 && isQiDui(cards)) return false;
  const countMap = cardsToCountMap(cards);
  let jiangFound = false;
  for (const count of countMap.values()) {
    if (count === 2) {
      if (jiangFound) return false;
      jiangFound = true;
    } else if (count !== 3 && count !== 4) {
      return false;
    }
  }
  return jiangFound;
}

/** 清一色：所有牌同花色 */
function isQingYiSe(cards: Card[]): boolean {
  const suit = cards[0].suit;
  return cards.every(c => c.suit === suit);
}

/**
 * 地龙：恰好碰过一次且从未杠牌，暗手在胡牌前正好由五个对子组成，
 * 唯一胡张为碰区的第四张同牌。
 */
export function isDiLong(
  player: PlayerState,
  huCard: Card,
  handIncludesHuCard = false,
  scoringRules: Pick<ScoringRules, 'enabledPatterns'> = DEFAULT_SCORING_RULES,
): boolean {
  if (!scoringRules.enabledPatterns.diLong || player.gangArea.length !== 0) return false;
  if (player.pengArea.length !== 3) return false;
  const pengCard = player.pengArea[0];
  if (!player.pengArea.every(card => cardEq(card, pengCard)) || !cardEq(huCard, pengCard)) {
    return false;
  }
  const readyHand = handIncludesHuCard
    ? removeOneCard(player.hand, huCard)
    : player.hand;
  if (!readyHand || readyHand.length !== 10) return false;
  const counts = cardsToCountMap(readyHand);
  return [...counts.values()].every(count => count === 2 || count === 4)
    && [...counts.values()].reduce((pairs, count) => pairs + count / 2, 0) === 5;
}

function removeOneCard(cards: Card[], target: Card): Card[] | null {
  const index = cards.findIndex(card => cardEq(card, target));
  return index < 0 ? null : [...cards.slice(0, index), ...cards.slice(index + 1)];
}

/** 若玩家当前处于地龙听牌，返回唯一听张。 */
export function getDiLongWaitCard(
  player: PlayerState,
  scoringRules: Pick<ScoringRules, 'enabledPatterns'> = DEFAULT_SCORING_RULES,
): Card | null {
  const card = player.pengArea[0];
  return card && isDiLong(player, card, false, scoringRules) ? { ...card } : null;
}

// ============================================================
// 听牌判定
// ============================================================

/**
 * 判断是否听牌（存在至少一张牌能胡）
 */
export function isTing(hand: Card[], meldCount = 0): boolean {
  return getTingCards(hand, meldCount).length > 0;
}

/** 判断玩家当前暗手牌是否听牌，包含已碰杠的固定面子。 */
export function isPlayerTing(
  player: PlayerState,
  scoringRules: Pick<ScoringRules, 'enabledPatterns'> = DEFAULT_SCORING_RULES,
): boolean {
  return getPlayerTingCards(player, scoringRules).length > 0;
}

/** 获取玩家结合当前碰杠区后的全部听牌。 */
export function getPlayerTingCards(
  player: PlayerState,
  scoringRules: Pick<ScoringRules, 'enabledPatterns'> = DEFAULT_SCORING_RULES,
): Card[] {
  if (isFlowerPig(player)) return [];
  if (player.shiSanLanWait) return [{ ...player.shiSanLanWait }];
  const waits = getTingCards(player.hand, fixedMeldCount(player));
  const diLongWait = getDiLongWaitCard(player, scoringRules);
  if (diLongWait && !waits.some(card => cardEq(card, diLongWait))) waits.push(diLongWait);
  return cardSort(waits.filter(card => isAllowedCard(player, card) && !isFlowerPig(player, card)));
}

/** 游戏规则中计作大牌的全部牌型。 */
export const BIG_HAND_PATTERNS: readonly Pattern[] = [
  'da_dui_zi',
  'dan_diao',
  'qing_yi_se',
  'qi_dui',
  'long_qi_dui',
  'di_long',
  'tian_hu',
  'di_hu',
  'bao_ting_hu',
  'shi_san_lan',
  'sha_bao_hu',
];

/** 判断一组已确定的胡牌牌型是否包含大牌。 */
export function hasBigHandPattern(patterns: readonly Pattern[]): boolean {
  return patterns.some(pattern => BIG_HAND_PATTERNS.includes(pattern));
}

/**
 * 返回玩家当前所有能胡成大牌的听张。
 * 只要任一听张对应的牌型包含大牌，即认为当前处于“大牌上听”。
 */
export function getPlayerBigHandTingCards(
  player: PlayerState,
  scoringRules: Pick<ScoringRules, 'enabledPatterns'> = DEFAULT_SCORING_RULES,
): Card[] {
  return getPlayerTingCards(player, scoringRules).filter(card => hasBigHandPattern(
    getPlayerPatterns(player, card, { scoringRules }),
  ));
}

/**
 * 获取所有听的牌
 */
export function getTingCards(hand: Card[], meldCount = 0): Card[] {
  // 枚举所有可能的牌（108张中未在手中的）
  const allCards = allPossibleCards();
  const handKeys = new Set(hand.map(cardKey));
  const result: Card[] = [];

  for (const card of allCards) {
    // 同一种牌最多4张，检查手中该牌数量是否已达上限
    const key = cardKey(card);
    const handCount = hand.filter(c => cardKey(c) === key).length;
    if (handCount >= 4) continue;

    if (canHuWithFixedMelds(hand, card, meldCount)) {
      // 去重：同牌面只记录一次
      if (!result.some(r => cardEq(r, card))) {
        result.push(card);
      }
    }
  }

  return cardSort(result);
}

// 第一次摸牌（含庄家起手）后、弃牌前检查全部 14 张。未出牌且未碰杠时
// 不可能已摸过第二次；弃牌被他人认领也不会清空 discardHistory。
export function canDeclareShiSanLan(player: PlayerState): boolean {
  if (player.gameRules?.shiSanLan === false || player.isBaoTing || player.hasBaoTing
    || player.discardHistory.length || player.pengArea.length || player.gangArea.length
    || player.hand.length !== 14) return false;
  return player.hand.every((card, i, hand) => hand.every((other, j) =>
    j <= i || card.suit !== other.suit || Math.abs(card.rank - other.rank) > 1));
}

/**
 * 首次出牌时，返回所有“打出后立即听牌”的报听弃牌。
 * 报听必须门清且只能发生在玩家自己的第一次出牌。
 */
export function getBaoTingDiscards(player: PlayerState): Card[] {
  if (player.gameRules?.baoTing === false) return [];
  if (
    player.isBaoTing
    || player.hasBaoTing
    || player.discardHistory.length > 0
    || player.pengArea.length > 0
    || player.gangArea.length > 0
  ) {
    return [];
  }

  const candidates = new Map<string, Card>();
  for (let index = 0; index < player.hand.length; index += 1) {
    const card = player.hand[index];
    const afterDiscard = [
      ...player.hand.slice(0, index),
      ...player.hand.slice(index + 1),
    ];
    if (isPlayerTing({ ...player, hand: afterDiscard })) candidates.set(cardKey(card), card);
  }
  return cardSort([...candidates.values()]);
}

function allPossibleCards(): Card[] {
  const suits: Suit[] = ['wan', 'tiao', 'tong'];
  const cards: Card[] = [];
  for (const suit of suits) {
    for (let rank = 1; rank <= 9; rank++) {
      cards.push({ suit, rank });
    }
  }
  return cards;
}

// ============================================================
// 碰/杠合法性判定
// ============================================================

export function canPeng(hand: Card[], discard: Card): boolean {
  const k = cardKey(discard);
  return hand.filter(c => cardKey(c) === k).length >= 2;
}

export function canMingGang(hand: Card[], discard: Card): boolean {
  const k = cardKey(discard);
  return hand.filter(c => cardKey(c) === k).length >= 3;
}

export function canAnGang(hand: Card[]): Card[][] {
  const countMap = cardsToCountMap(hand);
  const results: Card[][] = [];
  for (const [key, count] of countMap) {
    if (count >= 4) {
      const card = keyToCard(key);
      if (card) {
        results.push([card, card, card, card]);
      }
    }
  }
  return results;
}

/** 按计分规则汇总玩家已经成立的杠分。 */
export function calcGangScore(
  player: PlayerState,
  scoringRules: ScoringRules = DEFAULT_SCORING_RULES,
): number {
  return player.gangArea.reduce(
    (total, gang) => total + scoringRules.gangScores[gang.type],
    0,
  );
}

/** 明杠只针对放杠者；暗杠、补杠仍面向三家。effectiveTotals 用于保留烧杠后的零值。 */
export function calcGangScoresByOpponent(
  players: PlayerState[],
  effectiveTotals: Record<PlayerId, number>,
  scoringRules: ScoringRules = DEFAULT_SCORING_RULES,
): GangScoresByOpponent {
  const result: GangScoresByOpponent = {0:{},1:{},2:{},3:{}};
  for (const player of players) {
    const targeted = player.gangArea.filter(g => g.type === 'ming');
    const targetedTotal = targeted.length * scoringRules.gangScores.ming;
    const common = Math.max(0, effectiveTotals[player.id] - targetedTotal);
    for (const opponent of players.map(p => p.id)) {
      if (opponent === player.id) continue;
      result[player.id][opponent] = effectiveTotals[player.id] === 0 ? 0 : common
        + targeted.filter(g => g.fromPlayer === opponent).length * scoringRules.gangScores.ming;
    }
  }
  return result;
}

export function canBuGang(player: PlayerState, justDrawn: Card | undefined): Card | null {
  if (!justDrawn) return null;
  const k = cardKey(justDrawn);
  // 检查碰区是否有这张牌
  const inPeng = player.pengArea.some(c => cardKey(c) === k);
  if (!inPeng) return null;
  // 检查手中是否有这张牌（刚摸的）
  const inHand = player.hand.some(c => cardEq(c, justDrawn));
  if (!inHand) return null;
  return justDrawn;
}

/** 暗杠、放杠（明杠）和补杠均形成通行证；碰牌不形成通行证。 */
export function hasTongXingZheng(player: PlayerState): boolean {
  return player.gangArea.length > 0;
}

/**
 * 判断点炮胡资格。
 * 小牌必须持有杠形成的通行证；抢杠胡、杠上炮和杀报胡不受此限制。
 * 大牌始终可以点炮胡。
 */
export function canPlayerDianPaoHu(
  player: PlayerState,
  discard: Card,
  context: GameContext,
  options?: {
    isQiangGang?: boolean;
    isGangShangPao?: boolean;
    isShaBaoHu?: boolean;
    scoringRules?: Pick<ScoringRules, 'enabledPatterns'>;
  },
): boolean {
  const scoringRules = options?.scoringRules ?? DEFAULT_SCORING_RULES;
  if (!canPlayerHu(player, discard, scoringRules)) return false;

  const patterns = getPlayerPatterns(player, discard, { scoringRules });
  const isSmallHand = patterns.length === 1 && patterns[0] === 'normal';
  if (!isSmallHand) return true;

  const isGangShangPao = options?.isGangShangPao
    ?? context.table.lastDiscardIsGangShangPao === true;
  const discardingPlayer = context.players[context.table.currentPlayer];
  const isShaBaoHu = options?.isShaBaoHu
    ?? discardingPlayer?.isBaoTing === true;
  return hasTongXingZheng(player)
    || options?.isQiangGang === true
    || isGangShangPao
    || isShaBaoHu;
}

// ============================================================
// 合法动作列表
// ============================================================

/**
 * 获取当前玩家的合法动作
 */
export function getAvailableActions(
  player: PlayerState, table: TableState, context: GameContext,
  scoringRules: ScoringRules = DEFAULT_SCORING_RULES,
): Action[] {
  const actions = ordinaryActions(player, table, context, scoringRules);
  if (table.gameRules?.seaBottom?.mustWin && seaBottomActive(table.gameRules, table.wall.length)
    && actions.some(action => action.type === 'hu')) return [{ type: 'hu' }];
  return actions;
}

function ordinaryActions(
  player: PlayerState,
  table: TableState,
  context: GameContext,
  scoringRules: ScoringRules = DEFAULT_SCORING_RULES,
): Action[] {
  if(table.currentPhase==='exchange') return table.openingExchange && !table.openingExchange.submitted.includes(player.id)
    ? [{type:'exchange',cards:defaultExchangeCards(player.hand,table.openingExchange.rules)}] : [];
  if (player.isBaoTing) {
    return getBaoTingAvailableActions(player, table, context, scoringRules);
  }

  const actions: Action[] = [];
  const phase = table.currentPhase;

  if (phase === 'discard') {
    // 出牌阶段
    const hand = player.hand;

    // 可以出任意手牌（去重）
    const seen = new Set<string>();
    for (const card of hand) {
      const k = cardKey(card);
      if (!seen.has(k)) {
        seen.add(k);
        actions.push({ type: 'discard', card });
      }
    }

    // 暗杠
    const anGangCards = table.wall.length ? canAnGang(hand) : [];
    for (const cards of anGangCards) {
      actions.push({ type: 'an_gang', cards: cards as [Card, Card, Card, Card] });
    }

    // 补杠
    const buGangCard = table.wall.length ? canBuGang(player, table.lastDrawn) : null;
    if (buGangCard) {
      actions.push({ type: 'bu_gang', card: buGangCard });
    }

    // 报听与首张弃牌绑定，确保动作执行后恰好进入听牌。
    const shiSanLan = canDeclareShiSanLan(player);
    for (const card of shiSanLan ? hand : getBaoTingDiscards(player)) {
      actions.push({ type: 'bao_ting', card, ...(shiSanLan && { shiSanLan: true }) });
    }
  }

  if (phase === 'discard' || phase === 'response') {
    // 自摸胡：有刚摸的牌时检查
    if (phase === 'discard' && table.lastDrawn) {
      if (canPlayerSelfDraw(player, table.lastDrawn, scoringRules)) {
        actions.push({ type: 'hu' });
      }
    }
  }

  if (phase === 'response') {
    const discard = table.lastDiscard;
    if (!discard) return actions;

    // 胡（点炮）
    if (canPlayerDianPaoHu(player, discard, context, { scoringRules })) {
      actions.push({ type: 'hu' });
    }

    // 杠（明杠）
    if (table.wall.length && canMingGang(player.hand, discard)) {
      actions.push({ type: 'ming_gang', discard });
    }

    // 碰
    if (canPeng(player.hand, discard)) {
      actions.push({ type: 'peng', discard });
    }

    // pass
    actions.push({ type: 'pass' });
  }

  return actions;
}

/** 报听后锁手：自摸阶段只能摸切或胡，弃牌响应阶段只能胡或过。 */
function getBaoTingAvailableActions(
  player: PlayerState,
  table: TableState,
  context: GameContext,
  scoringRules: ScoringRules = DEFAULT_SCORING_RULES,
): Action[] {
  if (table.currentPhase === 'discard') {
    const drawnCard = table.lastDrawn;
    if (!drawnCard || !player.hand.some(card => cardEq(card, drawnCard))) return [];
    const actions: Action[] = [{ type: 'discard', card: drawnCard }];
    if (canPlayerSelfDraw(player, drawnCard, scoringRules)) actions.push({ type: 'hu' });
    return actions;
  }

  if (table.currentPhase === 'response') {
    const discard = table.lastDiscard;
    if (!discard) return [];
    const actions: Action[] = [];
    if (canPlayerDianPaoHu(player, discard, context, { scoringRules })) actions.push({ type: 'hu' });
    actions.push({ type: 'pass' });
    return actions;
  }

  return [];
}

// ============================================================
// 捉鸡
// ============================================================

/**
 * 翻牌鸡：给定翻出的牌，返回翻牌鸡
 * 翻出的牌+1，9→1循环
 */
export function getFanPaiJi(flipped: Card): Card {
  const newRank = flipped.rank === 9 ? 1 : flipped.rank + 1;
  return { suit: flipped.suit, rank: newRank };
}

/** 默认取下一点；可选加入翻出牌本身与上一点。 */
export function getFanPaiJiCards(
  flipped: Card,
  chickenRules: ChickenRules = DEFAULT_CHICKEN_RULES,
): Card[] {
  if (!chickenRules.enabled.fanPaiJi) return [];
  const cards: Card[] = [getFanPaiJi(flipped)];
  if (chickenRules.fanPai.benJi) cards.push({ ...flipped });
  if (chickenRules.fanPai.shangXiaJi) {
    cards.push({ suit: flipped.suit, rank: flipped.rank === 1 ? 9 : flipped.rank - 1 });
  }
  const seen = new Set<string>();
  return cards.filter(card => {
    const key = cardKey(card);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/**
 * 计算单个玩家的鸡分
 * @param player 玩家状态
 * @param changJiList 常鸡列表
 * @param fanPaiJiList 翻牌鸡列表（含金鸡判定后的实际鸡）
 * @param isBurned 是否被烧鸡（被抢杠/杠上炮点炮者）
 */
export function calcJiScore(
  player: PlayerState,
  changJiList: Card[],
  fanPaiJiList: Card[],
  isBurned: boolean,
): {
  score: number;
  details: { card: Card; value: number; reason: string }[];
} {
  if (isBurned) {
    return { score: 0, details: [] };
  }

  const details: { card: Card; value: number; reason: string }[] = [];
  let total = 0;

  // 收集所有鸡：手牌 + 打出 + 碰区 + 杠区
  const allCards = [
    ...player.hand,
    ...player.discardHistory,
    ...player.pengArea,
    ...player.gangArea.flatMap(g => g.cards),
  ];

  // 统计打出牌中常鸡第一次出现的位置（用于冲锋鸡/责任鸡判定）
  const firstDiscardJi: Map<string, { card: Card; index: number }> = new Map();
  player.discardHistory.forEach((c, i) => {
    const k = cardKey(c);
    if (isChangJi(c, changJiList) && !firstDiscardJi.has(k)) {
      firstDiscardJi.set(k, { card: c, index: i });
    }
  });

  // 常鸡判定
  for (const card of allCards) {
    if (isChangJi(card, changJiList)) {
      const k = cardKey(card);
      // 检查是否是冲锋鸡
      const firstDiscard = firstDiscardJi.get(k);
      if (firstDiscard && cardEq(firstDiscard.card, card)) {
        // 判断是否被碰杠（责任鸡）
        // 这里简化：需要上下文判定。由调用方传入责任鸡信息。
        // 如果未被碰杠，按计分配置应用冲锋鸡倍率
      }
    }
  }

  // 简化实现：这里需要更多上下文（哪些鸡被碰杠了）
  // 完整实现需要GameContext级别的信息
  // 暂时返回基础值，由调用方完善

  return { score: total, details };
}

/**
 * 完整鸡分计算（需要完整上下文）
 */
export function calcJiScoreFull(
  playerId: number,
  context: GameContext,
  fanPaiJi: Card | readonly Card[] | undefined,
  _huPlayerId: number | null,
  _specialHu: SpecialHu[],
  isTing: boolean,
  burnedPlayerId?: number,
  scoringRules: ScoringRules = DEFAULT_SCORING_RULES,
  chickenRules: ChickenRules = DEFAULT_CHICKEN_RULES,
): { score: number; isSuGuaDou: boolean } {
  const player = context.players[playerId];

  // 点炮者由引擎结算层确定，避免规则层从不完整上下文猜测。
  if (playerId === burnedPlayerId) return { score: 0, isSuGuaDou: false };

  return calcOwnedJiScore(player, context.table.discardRecords, isTing, fanPaiJi, scoringRules, chickenRules);
}

export function chargeDiscards(records: readonly DiscardRecord[], commonCards: readonly Card[], followChong: boolean) {
  const players = new Set<PlayerId>();
  const tiles = new Set<string>();
  const charges = new Set<DiscardRecord>();
  for (const record of records) {
    const firstPersonal = !players.has(record.playerId);
    players.add(record.playerId);
    if (!isChangJi(record.card, commonCards)) continue;
    const key = cardKey(record.card);
    const firstGlobal = !tiles.has(key);
    tiles.add(key);
    if (record.claimedBy === undefined && (firstGlobal || (followChong && firstPersonal && !record.afterMeld))) {
      charges.add(record);
    }
  }
  return charges;
}

function goldenChickenScore(rules: ScoringRules): number {
  return rules.fixedScores?.jinJi ?? rules.ji.changJiScore * rules.ji.jinJiMultiplier;
}

// 冲锋鸡与责任鸡共用计分方式，基础鸡已入账，只补差额。
function chargeAdjustment(base: number, rules: ScoringRules): number {
  return (rules.fixedScores?.chongFengJi ?? base * rules.ji.chongFengJiMultiplier) - base;
}

/** 单个玩家已有的鸡牌值；不计算与其他玩家的收付。 */
export function calcOwnedJiScore(
  player: PlayerState,
  discardRecords: DiscardRecord[],
  isTing: boolean,
  fanPaiJi: Card | readonly Card[] | undefined = undefined,
  scoringRules: ScoringRules = DEFAULT_SCORING_RULES,
  chickenRules: ChickenRules = DEFAULT_CHICKEN_RULES,
): { score: number; isSuGuaDou: boolean } {
  const playerId = player.id;
  const fanPaiJiCards = fanPaiJi
    ? Array.isArray(fanPaiJi) ? [...fanPaiJi] : [fanPaiJi as Card]
    : [];

  let total = 0;
  const allCards = collectScoringJiCards(
    player,
    isTing,
    discardRecords,
  );

  // 同一张牌即使同时命中常鸡与翻牌鸡也只计一次；重合时升级为金鸡。
  for (const card of allCards) {
    const isCommonChicken = chickenRules.enabled.changJi
      && isChangJi(card, chickenRules.changJiCards);
    const isFlippedChicken = chickenRules.enabled.fanPaiJi
      && fanPaiJiCards.some(jiCard => cardEq(card, jiCard));
    if (!isCommonChicken && !isFlippedChicken) continue;
    const value = isCommonChicken && isFlippedChicken && chickenRules.enabled.jinJi
      ? goldenChickenScore(scoringRules)
      : isCommonChicken
        ? scoringRules.ji.changJiScore
        : scoringRules.ji.fanPaiJiScore;
    total += value;
  }

  if (!chickenRules.enabled.changJi || !chickenRules.enabled.chongFengJi) {
    return { score: total, isSuGuaDou: false };
  }
  for (const record of chargeDiscards(discardRecords, chickenRules.changJiCards, chickenRules.enabled.followChong)) {
    if (record.playerId !== playerId) continue;
    const baseValue = chickenRules.enabled.fanPaiJi && chickenRules.enabled.jinJi
      && fanPaiJiCards.some(jiCard => cardEq(record.card, jiCard))
      ? goldenChickenScore(scoringRules)
      : scoringRules.ji.changJiScore;
    total += chargeAdjustment(baseValue, scoringRules);
  }

  return { score: total, isSuGuaDou: false };
}

/**
 * 计算责任鸡对责任人的逐对补差。
 * 被碰杠的首张常鸡归取得者所有，对打出者按配置的责任鸡分值补差。
 */
export function calcResponsibilityJiAdjustments(
  discardRecords: DiscardRecord[],
  fanPaiJi?: Card | readonly Card[],
  scoringRules: ScoringRules = DEFAULT_SCORING_RULES,
  chickenRules: ChickenRules = DEFAULT_CHICKEN_RULES,
): ResponsibilityJiAdjustments {
  if (!chickenRules.enabled.changJi || !chickenRules.enabled.chongFengJi) return {};
  const fanPaiJiCards = fanPaiJi
    ? Array.isArray(fanPaiJi) ? [...fanPaiJi] : [fanPaiJi as Card]
    : [];
  const firstGlobalChangJi = new Map<string, DiscardRecord>();
  for (const record of discardRecords) {
    const key = cardKey(record.card);
    if (isChangJi(record.card, chickenRules.changJiCards) && !firstGlobalChangJi.has(key)) {
      firstGlobalChangJi.set(key, record);
    }
  }

  const adjustments: ResponsibilityJiAdjustments = {};
  for (const record of firstGlobalChangJi.values()) {
    if (record.claimType === undefined) continue;
    const holders = record.claimType === 'hu'
      ? record.huClaimedBy ?? (record.claimedBy === undefined ? [] : [record.claimedBy])
      : record.claimedBy === undefined ? [] : [record.claimedBy];
    if (holders.length === 0) continue;
    const baseValue = chickenRules.enabled.fanPaiJi && chickenRules.enabled.jinJi
      && fanPaiJiCards.some(jiCard => cardEq(record.card, jiCard))
      ? goldenChickenScore(scoringRules)
      : scoringRules.ji.changJiScore;
    const responsibilityBonus = chargeAdjustment(baseValue, scoringRules);
    for (const holder of holders) {
      const byHolder = adjustments[holder] ?? {};
      byHolder[record.playerId] = (byHolder[record.playerId] ?? 0) + responsibilityBonus;
      adjustments[holder] = byHolder;
    }
  }
  return adjustments;
}

/** 收集玩家所有区域的牌 */
function collectScoringJiCards(
  player: PlayerState,
  isTing: boolean,
  discardRecords: DiscardRecord[],
): Card[] {
  const ownedDiscards = [...player.discardHistory];
  for (const record of discardRecords) {
    if (record.playerId !== player.id || record.claimType === undefined) continue;
    const claimedIndex = ownedDiscards.findIndex(card => cardEq(card, record.card));
    if (claimedIndex >= 0) ownedDiscards.splice(claimedIndex, 1);
  }

  const wonDiscards = discardRecords
    .filter(record => record.claimType === 'hu' && (
      record.huClaimedBy?.includes(player.id) || record.claimedBy === player.id
    ))
    .map(record => record.card);

  return [
    ...(isTing ? player.hand : []),
    ...(isTing ? wonDiscards : []),
    ...ownedDiscards,
    ...player.pengArea,
    ...player.gangArea.flatMap(g => g.cards),
  ];
}

/** 判断是否是指定鸡牌 */
function isJiCard(card: Card, jiCards: Card[]): boolean {
  return jiCards.some(c => cardEq(c, card));
}

// ============================================================
// 特殊胡判定
// ============================================================

/**
 * 获取特殊胡类型
 */
export function getSpecialHu(
  huPlayerId: number,
  context: GameContext,
  events: {
    isQiangGang?: boolean;
    isGangShangHua?: boolean;
    isGangShangPao?: boolean;
    hasGang?: boolean;
  },
): SpecialHu[] {
  const result: SpecialHu[] = [];

  if (events.isQiangGang) result.push('qiang_gang');
  if (events.isGangShangHua) result.push('gang_shang_hua');
  if (events.isGangShangPao) result.push('gang_shang_pao');

  // 通行证：有杠时小牌也可点炮胡
  const player = context.players[huPlayerId];
  if (hasTongXingZheng(player)) {
    result.push('tong_xing_zheng');
  }

  return result;
}

/** 特殊胡倍数 */
export const SPECIAL_HU_MULTIPLIER = DEFAULT_SCORING_RULES.specialHuMultipliers;

// ============================================================
// 素瓜豆判定
// ============================================================

/**
 * 素瓜豆：仅自摸时，胡牌玩家没有任何鸡，且不是大牌
 */
export function isSuGuaDou(
  patterns: Pattern[],
  jiScore: number,
  paymentType: 'zimo' | 'dianpao' = 'zimo',
): boolean {
  if (paymentType !== 'zimo') return false;
  if (jiScore > 0) return false;
  return !hasBigHandPattern(patterns);
}
