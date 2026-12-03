import { CHANG_JI, cardKey, type Card } from '@engine/types/card';
import type { ChickenRules } from '@engine/config/chicken';
import type { PlayerId, SettlementResult } from '@engine/types/game';
import { settlementChickenCards } from './settlementEffects';

export type ChickenTileZone = 'hand' | 'meld' | 'revealed';
export type ChickenTileStatus = 'fan' | 'chang' | 'reverse' | 'gold' | 'special';

export interface SpecialChickenHighlight {
  kind: 'chong_feng_ji' | 'responsibility_ji';
  playerId: PlayerId;
  card: Card;
  zone: ChickenTileZone;
}

export interface ChickenHighlightRules {
  enabled: boolean;
  cardKeys: ReadonlySet<string>;
  fanKeys: ReadonlySet<string>;
  changKeys: ReadonlySet<string>;
  goldKeys: ReadonlySet<string>;
  tingStatus: Record<PlayerId, boolean>;
  burnedPlayerId: PlayerId | null;
  specialChicken: SpecialChickenHighlight | null;
}

/** 抢杠胡或杠上炮时，点炮者烧鸡，名下所有鸡牌都不参与捉鸡。 */
export function burnedChickenPlayer(result: SettlementResult): PlayerId | null {
  if (result.paymentType !== 'dianpao' || result.dianPaoPlayer === undefined) return null;
  const winners = result.huPlayers ?? (result.huPlayer === null ? [] : [result.huPlayer]);
  const isBurned = winners.some(playerId => {
    const specialHu = result.huDetails?.[playerId]?.specialHu
      ?? (playerId === result.huPlayer ? result.specialHu : []);
    return specialHu.includes('qiang_gang') || specialHu.includes('gang_shang_pao');
  });
  return isBurned ? result.dianPaoPlayer : null;
}

export function buildChickenHighlightRules(
  result: SettlementResult,
  specialChicken: SpecialChickenHighlight | null = null,
): ChickenHighlightRules {
  const { cards, goldCards } = settlementChickenCards(result);
  const fanPaiJiCards = result.fanPaiJiCards ?? (result.fanPaiJi ? [result.fanPaiJi] : []);
  const changJiCards = result.changJiCards ?? CHANG_JI;
  return {
    enabled: result.paymentType !== 'liuju' && result.huPlayer !== null,
    cardKeys: new Set(cards.map(cardKey)),
    fanKeys: new Set(fanPaiJiCards.map(cardKey)),
    changKeys: new Set(changJiCards.map(cardKey)),
    goldKeys: new Set(goldCards.map(cardKey)),
    tingStatus: result.tingStatus,
    burnedPlayerId: burnedChickenPlayer(result),
    specialChicken,
  };
}

/** 对局中只公开常鸡；翻牌鸡在结算翻牌后再加入。 */
export function buildLiveChickenHighlightRules(
  chickenRules: ChickenRules,
  specialChicken: SpecialChickenHighlight | null,
): ChickenHighlightRules | null {
  if (!chickenRules.enabled.changJi || chickenRules.changJiCards.length === 0) return null;
  const keys = new Set(chickenRules.changJiCards.map(cardKey));
  return {
    enabled: true,
    cardKeys: keys,
    fanKeys: new Set(),
    changKeys: keys,
    goldKeys: new Set(),
    tingStatus: { 0: true, 1: true, 2: true, 3: true },
    burnedPlayerId: null,
    specialChicken,
  };
}

/**
 * 听牌者的鸡正常得分；未听者只有碰杠区和明牌区的鸡反赔，手牌鸡无效。
 * 烧鸡玩家与流局中的全部鸡牌均无效。
 */
export function chickenTileStatus(
  rules: ChickenHighlightRules,
  playerId: PlayerId,
  zone: ChickenTileZone,
  card: Card | string,
): ChickenTileStatus | null {
  const key = typeof card === 'string' ? card : cardKey(card);
  if (!rules.enabled || !rules.cardKeys.has(key) || rules.burnedPlayerId === playerId) return null;
  if (!rules.tingStatus[playerId]) return zone === 'hand' ? null : 'reverse';
  if (rules.goldKeys.has(key)) return 'gold';
  if (rules.fanKeys.has(key)) return 'fan';
  return 'chang';
}

/** 反赔状态保持暗淡；金鸡材质优先于冲锋鸡、责任鸡的红光。 */
export function chickenDisplayStatus(
  status: ChickenTileStatus | null,
  isSpecial: boolean,
): ChickenTileStatus | null {
  if (!status || status === 'reverse' || status === 'gold') return status;
  return isSpecial ? 'special' : status;
}
