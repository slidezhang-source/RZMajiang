import { BA_TONG, YI_JI, cardKey, type Card, type Suit } from '../types/card';

export interface ChickenRules {
  readonly enabled: Readonly<{
    /** 常鸡基础计分，并作为冲锋鸡、责任鸡的前提。 */
    changJi: boolean;
    /** 翻牌鸡基础计分，并作为金鸡的前提。 */
    fanPaiJi: boolean;
    /** 常鸡与翻牌鸡重合时应用金鸡倍率。 */
    jinJi: boolean;
    /** 首张常鸡应用冲锋鸡或责任鸡倍率。 */
    chongFengJi: boolean;
    followChong: boolean;
  }>;
  readonly changJiCards: readonly Card[];
  readonly fanPai: Readonly<{
    /** 翻出的牌本身计为翻牌鸡。 */
    benJi: boolean;
    /** 在默认下一点鸡之外，再把同花色的上一点计为翻牌鸡，1 与 9 循环相邻。 */
    shangXiaJi: boolean;
  }>;
}

export interface ChickenRulesOverrides {
  enabled?: Partial<ChickenRules['enabled']>;
  changJiCards?: readonly Card[];
  fanPai?: Partial<ChickenRules['fanPai']>;
}

const SUITS = new Set<Suit>(['wan', 'tiao', 'tong']);

function validateCard(value: unknown, path: string): Card {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`${path} 必须是麻将牌`);
  }
  const card = value as Partial<Card>;
  if (!SUITS.has(card.suit as Suit) || !Number.isInteger(card.rank) || card.rank! < 1 || card.rank! > 9) {
    throw new Error(`${path} 必须是万、条、筒的一至九点牌`);
  }
  return { suit: card.suit as Suit, rank: card.rank! };
}

function validateBoolean(value: unknown, path: string): boolean {
  if (typeof value !== 'boolean') throw new Error(`${path} 必须是布尔值`);
  return value;
}

export function validateChickenRules(value: unknown): ChickenRules {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('chickenRules 必须是对象');
  }
  const root = value as Partial<ChickenRules>;
  if (!Array.isArray(root.changJiCards)) throw new Error('chickenRules.changJiCards 必须是数组');
  if (!root.fanPai || typeof root.fanPai !== 'object') throw new Error('chickenRules.fanPai 必须是对象');

  const seen = new Set<string>();
  const changJiCards = root.changJiCards.map((card, index) => validateCard(card, `chickenRules.changJiCards[${index}]`))
    .filter(card => {
      const key = cardKey(card);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

  const rules: ChickenRules = {
    enabled: Object.freeze({
      changJi: validateBoolean(root.enabled?.changJi ?? true, 'chickenRules.enabled.changJi'),
      fanPaiJi: validateBoolean(root.enabled?.fanPaiJi ?? true, 'chickenRules.enabled.fanPaiJi'),
      jinJi: validateBoolean(root.enabled?.jinJi ?? true, 'chickenRules.enabled.jinJi'),
      followChong: validateBoolean(root.enabled?.followChong ?? false, 'chickenRules.enabled.followChong'),
      chongFengJi: validateBoolean(root.enabled?.chongFengJi ?? true, 'chickenRules.enabled.chongFengJi'),
    }),
    changJiCards: Object.freeze(changJiCards),
    fanPai: Object.freeze({
      benJi: validateBoolean(root.fanPai.benJi, 'chickenRules.fanPai.benJi'),
      shangXiaJi: validateBoolean(root.fanPai.shangXiaJi, 'chickenRules.fanPai.shangXiaJi'),
    }),
  };
  return Object.freeze(rules);
}

export const DEFAULT_CHICKEN_RULES = validateChickenRules({
  enabled: {
    changJi: true,
    fanPaiJi: true,
    jinJi: true,
    chongFengJi: true,
    followChong: false,
  },
  changJiCards: [YI_JI, BA_TONG],
  fanPai: {
    benJi: false,
    shangXiaJi: false,
  },
});

export function createChickenRules(overrides: ChickenRulesOverrides = {}): ChickenRules {
  return validateChickenRules({
    enabled: {
      ...DEFAULT_CHICKEN_RULES.enabled,
      ...overrides.enabled,
    },
    changJiCards: overrides.changJiCards ?? DEFAULT_CHICKEN_RULES.changJiCards,
    fanPai: {
      ...DEFAULT_CHICKEN_RULES.fanPai,
      ...overrides.fanPai,
    },
  });
}
