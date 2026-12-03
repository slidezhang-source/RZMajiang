import { cardEq, type Card } from '../types/card';
import type { GameContext, PlayerId, SettlementResult } from '../types/game';
import { isCompleteWall } from './table';

/** 胡牌后由胡牌者起牌；流局时庄家连庄，并从原庄家开始收牌。 */
export function getNoShuffleStartingPlayer(
  context: GameContext,
  settlement: Pick<SettlementResult, 'huPlayer'>,
): PlayerId {
  return settlement.huPlayer ?? context.table.dealer;
}

/**
 * 按“胡牌者起（流局则庄家起），手牌→碰杠区→弃牌区，最后接剩余牌墙”的顺序重建牌墙。
 * 返回值使用引擎约定：数组尾部为下一张牌。无法完整还原 108 张时返回 null。
 */
export function buildNoShuffleWall(
  context: GameContext,
  settlement: SettlementResult,
): Card[] | null {
  const winner = settlement.huPlayer;
  const startingPlayer = getNoShuffleStartingPlayer(context, settlement);

  const order = context.players.map((_, offset) => ((startingPlayer + offset) % context.players.length) as PlayerId);
  const records = context.table.discardRecords;
  let claimedWinningDiscardIndex = -1;
  if (
    settlement.paymentType === 'dianpao'
    && settlement.dianPaoPlayer !== undefined
    && settlement.winningCard
  ) {
    for (let index = records.length - 1; index >= 0; index -= 1) {
      const record = records[index];
      if (
        record.playerId === settlement.dianPaoPlayer
        && cardEq(record.card, settlement.winningCard)
        && (
          record.claimType === undefined
          || (record.claimType === 'hu' && (
            record.huClaimedBy?.includes(winner!) || record.claimedBy === winner
          ))
        )
      ) {
        claimedWinningDiscardIndex = index;
        break;
      }
    }
  }

  const drawOrder: Card[] = [];
  for (const playerId of order) {
    const player = context.players[playerId];
    drawOrder.push(...player.hand.map(cloneCard));
    if (winner !== null && playerId === winner && claimedWinningDiscardIndex >= 0 && settlement.winningCard) {
      drawOrder.push(cloneCard(settlement.winningCard));
    }
    drawOrder.push(...player.pengArea.map(cloneCard));
    for (const gang of player.gangArea) drawOrder.push(...gang.cards.map(cloneCard));
    records.forEach((record, index) => {
      if (
        record.playerId === playerId
        && record.claimedBy === undefined
        && index !== claimedWinningDiscardIndex
      ) {
        drawOrder.push(cloneCard(record.card));
      }
    });
  }

  // 翻牌鸡是结算时从牌墙前端翻出的实体牌，也必须回收到下一局牌墙。
  if (settlement.flippedCard) drawOrder.push(cloneCard(settlement.flippedCard));
  drawOrder.push(...[...context.table.wall].reverse().map(cloneCard));

  if (!isCompleteWall(drawOrder, context.table.gameRules?.allowedSuits)) return null;
  return drawOrder.reverse();
}

function cloneCard(card: Card): Card {
  return { suit: card.suit, rank: card.rank };
}
