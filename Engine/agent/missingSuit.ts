import { missingSuitDistance } from '../config/game';
import { cardEq } from '../types/card';
import type { DecisionAction, DecisionSnapshot } from '../types/snapshot';

/** 只给 AI 筛选更稳妥的候选，不修改引擎合法动作，也不重新编号。 */
export function preferMissingSuitActions<T>(
  snapshot: DecisionSnapshot,
  options: T[],
  actionFor: (option: T) => DecisionAction,
): T[] {
  if (!snapshot.gameRules?.missingSuit || snapshot.gameRules.allowedSuits.length < 3
    || snapshot.phase === 'exchange') return options;

  const player = { ...snapshot.self, gameRules: snapshot.gameRules, discardHistory: [], isTing: false };
  const distance = missingSuitDistance(player);
  const withDistance = options.map(option => {
    const action = actionFor(option);
    if (action.type !== 'discard' && action.type !== 'bao_ting') return { option, action };
    const index = player.hand.findIndex(card => cardEq(card, action.card));
    const hand = player.hand.filter((_, i) => i !== index);
    return { option, action, afterDiscard: missingSuitDistance({ ...player, hand }) };
  });
  const bestDiscard = Math.min(...withDistance.map(({ afterDiscard }) => afterDiscard ?? Infinity));

  const preferred = withDistance.filter(({ action, afterDiscard }) => {
    if (afterDiscard !== undefined) return afterDiscard === bestDiscard;
    if (action.type === 'hu' || action.type === 'pass') return true;
    const card = action.type === 'peng' || action.type === 'ming_gang' ? action.discard
      : action.type === 'an_gang' ? action.cards[0] : action.type === 'bu_gang' ? action.card : null;
    if (!card) return true;

    // 被碰杠的花色已经不能打光；这门的暗手张数不影响锁定后的清门距离。
    const afterLock = missingSuitDistance({ ...player, pengArea: [...player.pengArea, card] });
    if (afterLock > distance) return false;
    // 接近流局时，能立即把第三门打光就优先打出去，不依赖杠后补摸。
    if (distance > 0 && action.type !== 'peng' && snapshot.wallRemaining <= 1) return false;
    return true;
  }).map(({ option }) => option);

  return preferred.length ? preferred : options;
}
