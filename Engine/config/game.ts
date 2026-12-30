import type { Suit, Card } from '../types/card';
import type { PlayerId, PlayerState } from '../types/game';

export interface GameRules {
  mode: 'standard' | 'three' | 'two';
  missingSuit: boolean;
  allowedSuits: Suit[];
  /** Omitted in older profiles and whenever the rule is off. */
  seaBottom?: { multiplier: number; mustWin: boolean; range?: 'round' | 'last' };
  baoTing?: boolean;
  shiSanLan?: boolean;
}
export const DEFAULT_GAME_RULES: Readonly<GameRules> = Object.freeze({
  mode: 'standard', missingSuit: false, allowedSuits: ['wan', 'tiao', 'tong'] as Suit[],
  seaBottom: Object.freeze({ multiplier: 2, mustWin: false }),
});
export function validateGameRules(value?: unknown): GameRules {
  value = value ?? DEFAULT_GAME_RULES;
  if (typeof value !== 'object' || Array.isArray(value)) throw new Error('对局规则必须是对象');
  const v = value as GameRules;
  if (!['standard', 'three', 'two'].includes(v.mode)) throw new Error('游戏模式无效');
  if (typeof v.missingSuit !== 'boolean') throw new Error('缺一门必须是开关');
  if (!Array.isArray(v.allowedSuits) || v.allowedSuits.length < 2 || v.allowedSuits.length > 3
    || new Set(v.allowedSuits).size !== v.allowedSuits.length
    || v.allowedSuits.some(s => !['wan', 'tiao', 'tong'].includes(s))) throw new Error('可选花色须选择两种或三种不同花色');
  const sea = v.seaBottom;
  if (v.baoTing !== undefined && typeof v.baoTing !== 'boolean') throw new Error('报听必须是开关');
  if (v.shiSanLan !== undefined && typeof v.shiSanLan !== 'boolean') throw new Error('十三烂必须是开关');
  if (sea?.range !== undefined && sea.range !== 'round' && sea.range !== 'last') throw new Error('海底范围无效');
  if (sea !== undefined && (!sea || !Number.isFinite(sea.multiplier) || sea.multiplier <= 0
    || typeof sea.mustWin !== 'boolean')) throw new Error('海底倍率须为正数，海底必胡须为开关');
  return {
    mode: v.mode, missingSuit: v.missingSuit,
    allowedSuits: (['wan', 'tiao', 'tong'] as Suit[]).filter(suit => v.allowedSuits.includes(suit)),
    ...(v.baoTing === false ? { baoTing: false } : {}),
    ...(v.shiSanLan === false ? { shiSanLan: false } : {}),
    ...(sea ? { seaBottom: { multiplier: sea.multiplier, mustWin: sea.mustWin,
      ...(sea.range ? { range: sea.range } : {}) } } : {}),
  };
}
export function seaBottomActive(rules: GameRules | undefined, wallRemaining: number): boolean {
  if (!rules?.seaBottom || wallRemaining < 0) return false;
  // 旧方案固定最后四张，新方案按实际座位数计算一圈。
  if (rules.seaBottom.range === 'last') return wallRemaining === 0;
  return wallRemaining < (rules.seaBottom.range === 'round' ? activePlayerIds(rules).length : 4);
}

export function activePlayerIds(rules: Pick<GameRules, 'mode'> = DEFAULT_GAME_RULES): PlayerId[] {
  return ([0, 1, 2, 3] as PlayerId[]).slice(0, rules.mode === 'two' ? 2 : rules.mode === 'three' ? 3 : 4);
}
/** 规则随本局玩家状态传递，所有听胡入口共享此判定。 */
export function isFlowerPig(player: PlayerState, extraCard?: Card): boolean {
  // 十三烂必有三门，声明后仅按指定听张判断。
  if (player.shiSanLanWait) return false;
  if (!player.gameRules?.missingSuit) return false;
  return new Set([...player.hand, ...player.pengArea, ...player.gangArea.flatMap(g => g.cards),
    ...(extraCard ? [extraCard] : [])].map(c => c.suit)).size === 3;
}
export function isAllowedCard(player: PlayerState, card: Card): boolean {
  return (player.gameRules?.allowedSuits ?? DEFAULT_GAME_RULES.allowedSuits).includes(card.suit);
}

/** 还需打掉多少张才能缺门；已固定在碰杠区的花色不能消除。 */
export function missingSuitDistance(player: PlayerState): number {
  if (!isFlowerPig(player)) return 0;
  const fixed = new Set([...player.pengArea, ...player.gangArea.flatMap(g=>g.cards)].map(c=>c.suit));
  const removable = (['wan','tiao','tong'] as Suit[]).filter(s=>!fixed.has(s));
  return removable.length ? Math.min(...removable.map(s=>player.hand.filter(c=>c.suit===s).length)) : 14;
}

/** 保证所有人按配置提交时，原牌墙仍足够原子递补，避免最后一人无法完成换牌。 */
export function validateGameExchange(rules: GameRules, exchange?: import('./exchange').OpeningExchangeRules | null): void {
  if (!exchange || exchange.source !== 'wall') return;
  const n = activePlayerIds(rules).length;
  const available = rules.allowedSuits.length * 36 - n * 13 - 1;
  const count = exchange.mode === 'equal' ? exchange.count : exchange.maxCount;
  const required = exchange.mode === 'free' ? Math.min(count, 14) + (n - 1) * Math.min(count, 13) : count * n;
  if (required > available) throw new Error(`当前人数与花色配置下，牌墙递补每人最多可换 ${Math.floor(available / n)} 张`);
}
