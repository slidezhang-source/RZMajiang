import { cardKey, cardSort, cardsToCountMap, type Card } from '../types/card';

export type OpeningExchangeRules =
  | { mode: 'equal'; count: number; sameSuit: boolean; source: 'players' | 'wall' }
  | { mode: 'free'; maxCount: number; sameSuit: boolean; source: 'wall' };

export function validateOpeningExchange(value: unknown): OpeningExchangeRules | null {
  if (value == null) return null;
  if (typeof value !== 'object' || Array.isArray(value)) throw new Error('换牌规则必须是对象');
  const r = value as Record<string, unknown>;
  if (typeof r.sameSuit !== 'boolean') throw new Error('换牌同花色选项必须为布尔值');
  if (r.mode === 'equal') {
    const limit = r.sameSuit ? 5 : 13;
    if (!Number.isInteger(r.count) || (r.count as number) < 1 || (r.count as number) > limit) throw new Error(`等量换牌数量必须为1～${limit}`);
    if (r.source !== 'players' && r.source !== 'wall') throw new Error('无效的换牌来源');
    return {mode:'equal',count:r.count as number,sameSuit:r.sameSuit,source:r.source};
  }
  if (r.mode === 'free') {
    if (r.source !== 'wall') throw new Error('自由换牌只能从牌墙递补');
    if (!Number.isInteger(r.maxCount) || (r.maxCount as number) < 0 || (r.maxCount as number) > 14) throw new Error('自由换牌上限必须为0～14');
    return {mode:'free',maxCount:r.maxCount as number,sameSuit:r.sameSuit,source:'wall'};
  }
  throw new Error('无效的换牌模式');
}

/** Returns a useful rejection reason without mutating the hand. */
export function validateExchangeCards(hand: readonly Card[], cards: unknown, rules: OpeningExchangeRules): string | null {
  if (!Array.isArray(cards) || cards.length > 14) return '换牌必须是至多14张牌的数组';
  const max = rules.mode === 'equal' ? rules.count : Math.min(rules.maxCount, hand.length);
  if (cards.length > max || (rules.mode === 'equal' && cards.length !== max)) return '换牌数量不符合规则';
  const remaining = cardsToCountMap([...hand]);
  for (const card of cards) {
    if (!card || !['wan','tiao','tong'].includes(card.suit) || !Number.isInteger(card.rank) || card.rank < 1 || card.rank > 9) return '换牌包含非法牌面';
    const key = cardKey(card);
    if (!(remaining.get(key) ?? 0)) return '所选牌超过手牌中实际持有数量';
    remaining.set(key, remaining.get(key)! - 1);
  }
  if (rules.sameSuit && new Set(cards.map(card => card.suit)).size > 1) return '换出的牌必须同花色';
  return null;
}

export function defaultExchangeCards(hand: readonly Card[], rules: OpeningExchangeRules): Card[] {
  if (rules.mode === 'free') return [];
  const sorted = cardSort([...hand]);
  const eligible = rules.sameSuit ? ['wan','tiao','tong'].map(suit => sorted.filter(c => c.suit === suit)).find(cards => cards.length >= rules.count) : sorted;
  if (!eligible || eligible.length < rules.count) throw new Error('当前手牌无法满足换牌规则');
  return eligible.slice(0, rules.count).map(card => ({...card}));
}
