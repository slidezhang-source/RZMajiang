import { isFlowerPig, isAllowedCard } from '@engine/config/game';
import { calcGangScore, calcOwnedJiScore, calcResponsibilityJiAdjustments, getDiLongWaitCard, getPlayerPatterns, getTingCards } from '@engine/core/rules';
import { DEFAULT_CHICKEN_RULES, type ChickenRules } from '@engine/config/chicken';
import { DEFAULT_SCORING_RULES, type ScoringRules } from '@engine/config/scoring';
import { calcPatternScore } from '@engine/core/settlement';
import { cardKey, type Card } from '@engine/types/card';
import type { DiscardRecord, GangEntry, Pattern, PlayerId, PlayerState } from '@engine/types/game';

export interface TingWait {
  card: Card;
  remaining: number;
  /** 以该牌胡牌时可确定的基础牌型分（不含鸡、杠及胡法倍数）。 */
  score: number;
  patterns?: Pattern[];
  /** 普通弃牌出现时是否具备点炮胡资格；特殊胡仍可能豁免。 */
  normalDianPaoEligible: boolean;
}

export interface TingHint {
  waits: TingWait[];
  totalRemaining: number;
  jiScore?: number;
  gangScore?: number;
  responsibilityScore?: number;
  baoTing?: 'declared' | 'preview';
}

export interface TingScoreContext {
  gameRules?: import('@engine/config/game').GameRules;
  playerId?: PlayerId;
  discardHistory?: Card[];
  discardRecords?: DiscardRecord[];
  chickenRules?: ChickenRules;
  isBaoTing?: boolean;
  shiSanLanWait?: Card;
  previewBaoTing?: boolean;
  pengCards?: Card[];
  gangEntries?: GangEntry[];
  scoringRules?: ScoringRules;
}

function visibleCountMap(cards: Card[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const card of cards) {
    const key = cardKey(card);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
}

function waitPatternInfo(
  readyHand: Card[],
  card: Card,
  context: TingScoreContext,
): Pick<TingWait, 'score' | 'patterns' | 'normalDianPaoEligible'> {
  const player: PlayerState = {
    id: 0,
    hand: readyHand,
    pengArea: context.pengCards ?? [],
    gangArea: context.gangEntries ?? [],
    discardHistory: [],
    isTing: true,
    isBaoTing: Boolean(context.isBaoTing || context.previewBaoTing),
    hasBaoTing: Boolean(context.isBaoTing),
    shiSanLanWait: context.shiSanLanWait,
  };
  const scoringRules = context.scoringRules ?? DEFAULT_SCORING_RULES;
  const patterns = getPlayerPatterns(player, card, { scoringRules });
  return {
    score: calcPatternScore(patterns, [], false, scoringRules),
    patterns,
    normalDianPaoEligible: context.gangEntries?.length
      ? true
      : !(patterns.length === 1 && patterns[0] === 'normal'),
  };
}

function waitsForPlayer(
  readyHand: Card[],
  meldCount: number,
  scoreContext: TingScoreContext,
): Card[] {
  if (scoreContext.shiSanLanWait) return [scoreContext.shiSanLanWait];
  const waits = getTingCards(readyHand, meldCount);
  const diLongWait = getDiLongWaitCard({
    id: 0,
    hand: readyHand,
    pengArea: scoreContext.pengCards ?? [],
    gangArea: scoreContext.gangEntries ?? [],
    discardHistory: [],
    isTing: false,
    isBaoTing: false,
    hasBaoTing: false,
  }, scoreContext.scoringRules ?? DEFAULT_SCORING_RULES);
  if (diLongWait && !waits.some(card => cardKey(card) === cardKey(diLongWait))) {
    waits.push(diLongWait);
  }
  const player: PlayerState = {id:0, hand:readyHand, pengArea:scoreContext.pengCards ?? [],
    gangArea:scoreContext.gangEntries ?? [], discardHistory:[], isTing:false, isBaoTing:false, hasBaoTing:false, gameRules:scoreContext.gameRules};
  return waits.filter(c => isAllowedCard(player,c) && !isFlowerPig(player,c));
}

function createHint(
  readyHand: Card[],
  waits: Card[],
  counts: ReadonlyMap<string, number>,
  scoreContext: TingScoreContext,
  ownedHand: Card[] = readyHand,
): TingHint | null {
  if (waits.length === 0) return null;
  const detailedWaits = waits.map(card => {
    const patternInfo = waitPatternInfo(readyHand, card, scoreContext);
    return {
      card,
      remaining: Math.max(0, 4 - (counts.get(cardKey(card)) ?? 0)),
      ...patternInfo,
    };
  });
  const player: PlayerState = {
    id: scoreContext.playerId ?? 0, hand: ownedHand,
    pengArea: scoreContext.pengCards ?? [], gangArea: scoreContext.gangEntries ?? [],
    discardHistory: scoreContext.discardHistory ?? [], isTing: true,
    isBaoTing: Boolean(scoreContext.isBaoTing), hasBaoTing: Boolean(scoreContext.isBaoTing),
  };
  const records = scoreContext.discardRecords ?? [];
  const scoring = scoreContext.scoringRules ?? DEFAULT_SCORING_RULES;
  const chicken = scoreContext.chickenRules ?? DEFAULT_CHICKEN_RULES;
  const responsibility = calcResponsibilityJiAdjustments(records, undefined, scoring, chicken)[player.id];
  const responsibilityScore = Object.values(responsibility ?? {}).reduce((sum, value) => sum + (value ?? 0), 0);
  return {
    jiScore: calcOwnedJiScore(player, records, true, undefined, scoring, chicken).score + responsibilityScore,
    gangScore: calcGangScore(player, scoring),
    responsibilityScore,
    baoTing: scoreContext.isBaoTing ? 'declared' : scoreContext.previewBaoTing ? 'preview' : undefined,
    waits: detailedWaits,
    totalRemaining: detailedWaits.reduce((total, wait) => total + wait.remaining, 0),
  };
}

/** 计算当前手牌中每一种“打出后听牌”的牌及其听口。 */
export function getDiscardTingHints(
  hand: Card[],
  meldCount: number,
  visibleCards: Card[],
  scoreContext: TingScoreContext = {},
): Map<string, TingHint> {
  const hints = new Map<string, TingHint>();
  const counts = visibleCountMap(visibleCards);
  for (let index = 0; index < hand.length; index += 1) {
    const discard = hand[index];
    const key = cardKey(discard);
    if (hints.has(key)) continue;
    const afterDiscard = [...hand.slice(0, index), ...hand.slice(index + 1)];
    const hint = createHint(
      afterDiscard,
      waitsForPlayer(afterDiscard, meldCount, scoreContext),
      counts,
      { ...scoreContext,
        discardHistory: [...(scoreContext.discardHistory ?? []), discard],
        discardRecords: [...(scoreContext.discardRecords ?? []), { playerId: scoreContext.playerId ?? 0, card: discard }],
      },
    );
    if (hint) hints.set(key, hint);
  }
  return hints;
}

/**
 * 获取玩家当前已形成的听口。
 * 摸牌后的 14 张状态会移除刚摸牌，继续展示摸牌前已经形成的听口。
 */
export function getCurrentTingHint(
  hand: Card[],
  meldCount: number,
  visibleCards: Card[],
  lastDrawnIndex: number | null,
  scoreContext: TingScoreContext = {},
): TingHint | null {
  const readyHandSize = 13 - meldCount * 3;
  const counts = visibleCountMap(visibleCards);
  if (hand.length === readyHandSize) {
    return createHint(hand, waitsForPlayer(hand, meldCount, scoreContext), counts, scoreContext);
  }
  if (
    hand.length === readyHandSize + 1
    && lastDrawnIndex !== null
    && lastDrawnIndex >= 0
    && lastDrawnIndex < hand.length
  ) {
    const handBeforeDraw = hand.filter((_, index) => index !== lastDrawnIndex);
    return createHint(
      handBeforeDraw,
      waitsForPlayer(handBeforeDraw, meldCount, scoreContext),
      counts,
      scoreContext,
      hand,
    );
  }
  return null;
}

/** 从公开操作还原完整弃牌记录，保留被碰杠取走的牌及其归属。 */
export function tingDiscardRecords(entries: readonly { player: PlayerId; action: string; card?: Card }[]): DiscardRecord[] {
  const records: DiscardRecord[] = [];
  let latest: DiscardRecord | undefined;
  for (const entry of entries) {
    if (entry.action === 'draw') latest = undefined;
    if (!entry.card) continue;
    if (entry.action === 'discard') {
      latest = { playerId: entry.player, card: entry.card };
      records.push(latest);
    } else if (latest && cardKey(latest.card) === cardKey(entry.card)
      && ['peng', 'ming_gang', 'dian_pao_hu'].includes(entry.action)) {
      latest.claimedBy = entry.player;
      latest.claimType = entry.action === 'dian_pao_hu' ? 'hu' : entry.action as 'peng' | 'ming_gang';
      if (latest.claimType === 'hu') latest.huClaimedBy = [...(latest.huClaimedBy ?? []), entry.player];
      else latest = undefined;
    }
  }
  return records;
}
