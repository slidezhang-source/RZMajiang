import { pickHuVariant } from './huVariants';
import type { Pattern, SettlementResult } from '@engine/types/game';
import { CHANG_JI, cardEq, cardKey } from '@engine/types/card';
import type { GameEffect } from '../state/gameReducer';

export type CombinedPattern = 'qing_da_dui' | 'qing_qi_dui' | 'qing_long_qi_dui' | 'qing_di_long' | 'qing_dan_diao';
export type BigHandPattern = Exclude<Pattern, 'normal'> | CombinedPattern;
export const PATTERN_TITLES: Record<BigHandPattern, string> = {
  qing_da_dui: '清大对', qing_qi_dui: '清七对', qing_long_qi_dui: '清龙七', qing_di_long: '清地龙',
  qing_dan_diao: '清单吊',
  da_dui_zi: '对对胡', dan_diao: '单吊', qing_yi_se: '清一色', qi_dui: '七对',
  long_qi_dui: '龙七对', tian_hu: '天胡', di_hu: '地胡',
  di_long: '地龙',
  shi_san_lan: '十三烂', bao_ting_hu: '报听胡', sha_bao_hu: '杀报胡',
};

/** 只合并表现层，结算中的原始牌型与加算分值保持完整。 */
export function bigHandPatterns(patterns: readonly Pattern[]): BigHandPattern[] {
  const unique = [...new Set(patterns)].filter((p): p is Exclude<Pattern, 'normal'> => p !== 'normal');
  const combinations = [
    ['dan_diao', 'qing_dan_diao'],
    ['long_qi_dui', 'qing_long_qi_dui'], ['di_long', 'qing_di_long'],
    ['qi_dui', 'qing_qi_dui'], ['da_dui_zi', 'qing_da_dui'],
  ] as const;
  const pair = unique.includes('qing_yi_se') ? combinations.find(([base]) => unique.includes(base)) : undefined;
  if (!pair) return unique;
  const first = Math.min(unique.indexOf('qing_yi_se'), unique.indexOf(pair[0]));
  return unique.flatMap((pattern, index): BigHandPattern[] => index === first ? [pair[1]]
    : pattern === 'qing_yi_se' || pattern === pair[0] ? [] : [pattern]);
}

export function settlementChickenCards(result: SettlementResult): { cards: import('@engine/types/card').Card[]; goldCards: import('@engine/types/card').Card[] } {
  const fanPaiJiCards = result.fanPaiJiCards ?? (result.fanPaiJi ? [result.fanPaiJi] : []);
  const changJiCards = result.changJiCards ?? CHANG_JI;
  const cards = [...changJiCards, ...fanPaiJiCards]
    .filter((card, index, candidates) => candidates.findIndex(candidate => cardEq(candidate, card)) === index)
    .map(card => ({ ...card }));
  const goldCards = result.jinJiEnabled === false ? [] : fanPaiJiCards
    .filter(fanJi => changJiCards.some(changJi => cardEq(fanJi, changJi)))
    .filter((card, index, candidates) => candidates.findIndex(candidate => cardKey(candidate) === cardKey(card)) === index)
    .map(card => ({ ...card }));
  return { cards, goldCards };
}

/** 结算是特殊胡的权威来源；普通胡与特殊胡只选择一种，双方属于同一个特效。 */
export function winningEffects(result: SettlementResult, random = Math.random): Omit<GameEffect, 'id'>[] {
  if (result.huPlayer === null || result.paymentType === 'liuju') return [];
  return (result.huPlayers ?? [result.huPlayer]).flatMap(player => {
    const detail = result.huDetails?.[player];
    const card = detail?.winningCard ?? result.winningCard;
    if (!card) return [];
    const special = detail?.specialHu ?? result.specialHu ?? [];
    const kind = special.includes('qiang_gang') ? 'qiang_gang'
      : special.includes('gang_shang_pao') ? 'gang_shang_pao'
      : special.includes('gang_shang_hua') ? 'gang_shang_hua' : 'hu';
    const patterns = detail?.patterns ?? result.patterns;
    const sourcePlayer = result.paymentType === 'zimo' ? undefined : result.dianPaoPlayer;
    const moon: Omit<GameEffect, 'id'>[] = result.seaBottomMultiplier
      ? [{ kind: sourcePlayer === undefined ? 'sea_draw' : 'sea_discard', player, card, sourcePlayer }] : [];
    if (kind === 'hu' && moon.length) return moon;
    if (kind === 'hu' && patterns.some(pattern => pattern === 'tian_hu' || pattern === 'di_hu')) return [];
    return [{ kind, player, card,
      ...(kind === 'hu' ? { huVariant: pickHuVariant(random) } : {}),
      sourcePlayer }, ...moon];
  });
}

/** 接在胡牌事件之后：依次播放大牌、翻鸡和全桌捉鸡。海底无牌可翻时不生成空特效。 */
function tileSettlementEffects(result: SettlementResult): Omit<GameEffect, 'id'>[] {
  const winners = result.huPlayers ?? (result.huPlayer === null ? [] : [result.huPlayer]);
  const bigHandEffects = winners.flatMap(player => {
    const detail = result.huDetails?.[player];
    const card = detail?.winningCard ?? result.winningCard;
    if (!card) return [];
    return bigHandPatterns(detail?.patterns ?? result.patterns)
      .map(pattern => ({ kind: 'big_hand' as const, player, card, pattern,
        ...(pattern === 'sha_bao_hu' && result.dianPaoPlayer !== undefined ? { sourcePlayer: result.dianPaoPlayer } : {}),
      }));
  });
  const fanPaiJiCards = result.fanPaiJiCards ?? (result.fanPaiJi ? [result.fanPaiJi] : []);
  if (!result.flippedCard || fanPaiJiCards.length === 0 || result.huPlayer === null) {
    return bigHandEffects;
  }
  const changJiCards = result.changJiCards ?? CHANG_JI;
  const { cards: allJiCards, goldCards } = settlementChickenCards(result);
  const revealedChickens = fanPaiJiCards.filter((card, index, cards) =>
    cards.findIndex(other => cardEq(other, card)) === index
    && (!changJiCards.some(chang => cardEq(chang, card)) || goldCards.some(gold => cardEq(gold, card))));
  return [
    ...bigHandEffects,
    {
      kind: 'fan_ji',
      player: result.huPlayer,
      card: result.flippedCard,
      fanJiStage: 'sequence',
      relatedCards: revealedChickens.map(card => ({ ...card })),
      goldCards,
      isGold: goldCards.length > 0,
    },
    {
      kind: 'catch_ji',
      player: result.huPlayer,
      card: result.flippedCard,
      relatedCards: allJiCards,
      goldCards,
    },
  ];
}

/** 每个计分阶段携带同一份权威结算结果，单机与联机共用。 */
export function settlementEffects(result: SettlementResult): Omit<GameEffect, 'id'>[] {
  const tileEffects = tileSettlementEffects(result);
  const suGuaDou: Omit<GameEffect, 'id'>[] = result.paymentType === 'zimo'
    ? (result.huPlayers ?? (result.huPlayer === null ? [] : [result.huPlayer])).flatMap(player => {
      const detail = result.huDetails?.[player];
      const card = detail?.winningCard ?? result.winningCard;
      return card && (detail?.isSuGuaDou ?? result.isSuGuaDou)
        ? [{ kind: 'su_gua_dou' as const, player, card }] : [];
    }) : [];
  // 无翻牌时仍完成捉鸡确认，再揭示素瓜豆；不提前展示已翻倍的牌分。
  if (suGuaDou.length && !tileEffects.some(effect => effect.kind === 'catch_ji')) {
    const { cards, goldCards } = settlementChickenCards(result);
    tileEffects.push({kind:'catch_ji', player:suGuaDou[0].player, card:suGuaDou[0].card, relatedCards:cards, goldCards});
  }
  const score = (kind: 'score_pattern' | 'score_pattern_pair' | 'score_ji' | 'score_pair', player = result.huPlayer ?? result.dealer ?? 0): Omit<GameEffect, 'id'> => ({
    kind, player,
    card: result.winningCard ?? result.flippedCard ?? { suit: 'wan', rank: 1 },
    settlement: result,
  });
  const winners = result.huPlayers ?? (result.huPlayer === null ? [] : [result.huPlayer]);
  if (result.paymentType === 'liuju') return [score('score_pattern'), score('score_pattern_pair')];
  return [
    ...tileEffects,
    ...suGuaDou,
    ...winners.flatMap(player => [score('score_pattern', player), score('score_pattern_pair', player)]),
    score('score_ji'),
    score('score_pair'),
  ];
}
