import type { GameEffect } from '../state/gameReducer';

/** 胡牌动画队列全部结束后，才允许结算面板入场。 */
export function shouldShowSettlement(
  hasSettlement: boolean,
  settlementVisible: boolean,
  effects: readonly GameEffect[],
): boolean {
  return hasSettlement
    && settlementVisible
    && !effects.some(effect => effect.kind.startsWith('score_') || effect.kind.startsWith('sea_') || effect.kind === 'qiang_gang' || effect.kind === 'gang_shang_pao' || effect.kind === 'gang_shang_hua' || effect.kind === 'hu' || effect.kind === 'big_hand' || effect.kind === 'fan_ji' || effect.kind === 'catch_ji');
}

export type ChickenHighlightMode = 'animated' | 'persistent' | null;

/** 捉鸡开始前不提前剧透；捉鸡完成后标记持续保留，供“查看牌桌”使用。 */
export function chickenHighlightMode(
  hasChickenSettlement: boolean,
  effects: readonly GameEffect[],
): ChickenHighlightMode {
  if (!hasChickenSettlement) return null;
  if (effects[0]?.kind === 'catch_ji') return 'animated';
  if (effects.some(effect => effect.kind === 'catch_ji')) return null;
  return 'persistent';
}
