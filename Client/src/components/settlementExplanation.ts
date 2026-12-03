import type { PlayerId, SettlementResult } from '@engine/types/game';

export function settlementPlayerNames(selfPlayerId: PlayerId = 0): string[] {
  return ['玩家A', '玩家B', '玩家C', '玩家D'].map((name, id) => id === selfPlayerId ? '你' : name);
}

/** 使用本次逐家结算的实际牌值；不从牌面重新推算自定义倍率。 */
export function explainJiPayment(options: {
  selfName: string; opponentName: string;
  selfValue: number; opponentValue: number;
  selfTing: boolean; opponentTing: boolean;
  isDraw: boolean;
}): string {
  const { selfName, opponentName, selfValue, opponentValue, selfTing, opponentTing, isDraw } = options;
  if (isDraw) return '流局不捉鸡，鸡分不结算。';
  if (selfTing && opponentTing) return `双方已听，鸡牌值相抵：${selfValue} − ${opponentValue} = ${selfValue - opponentValue}分。`;
  if (selfTing) return `${selfName}已听，${opponentName}未听，收取双方鸡牌值：${selfValue} + ${opponentValue} = ${selfValue + opponentValue}分。`;
  if (opponentTing) return `${selfName}未听，${opponentName}已听，支付双方鸡牌值：${selfValue} + ${opponentValue} = ${selfValue + opponentValue}分。`;
  return '双方未听，鸡分不结算。';
}
