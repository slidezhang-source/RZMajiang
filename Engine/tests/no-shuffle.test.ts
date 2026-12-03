import { describe, expect, it } from 'vitest';
import { buildNoShuffleWall, getNoShuffleStartingPlayer } from '../core/noShuffle';
import { allCards } from '../types/card';
import type { GameContext, PlayerId, PlayerState, SettlementResult } from '../types/game';

describe('不洗牌模式', () => {
  it('从胡牌者开始按手牌、碰杠区、弃牌区和剩余牌墙重建摸牌顺序', () => {
    const cards = allCards();
    const players = ([0, 1, 2, 3] as PlayerId[]).map((id, index) => player(id, cards.slice(index * 13, index * 13 + 13)));
    const wall = cards.slice(52).reverse();
    const context: GameContext = {
      players,
      table: {
        wall,
        discardZone: [],
        discardRecords: [],
        currentPhase: 'settlement',
        currentPlayer: 2,
        dealer: 0,
        turnCount: 0,
        tongXingZheng: new Set(),
      },
    };

    const rebuilt = buildNoShuffleWall(context, {
      huPlayer: 2,
      paymentType: 'zimo',
    } as SettlementResult);

    expect(rebuilt).not.toBeNull();
    const drawOrder = [...rebuilt!].reverse();
    expect(drawOrder.slice(0, 13)).toEqual(players[2].hand);
    expect(drawOrder.slice(13, 26)).toEqual(players[3].hand);
    expect(drawOrder).toHaveLength(108);
  });

  it('牌张不完整时返回 null，由开局逻辑降级为洗牌', () => {
    const context: GameContext = {
      players: ([0, 1, 2, 3] as PlayerId[]).map(id => player(id, [])),
      table: {
        wall: [], discardZone: [], discardRecords: [], currentPhase: 'settlement',
        currentPlayer: 0, dealer: 0, turnCount: 0, tongXingZheng: new Set(),
      },
    };
    expect(buildNoShuffleWall(context, { huPlayer: null } as SettlementResult)).toBeNull();
    expect(buildNoShuffleWall(context, { huPlayer: 0, paymentType: 'zimo' } as SettlementResult)).toBeNull();
  });

  it('流局仍按不洗牌续局：庄家连庄并从庄家开始收牌', () => {
    const cards = allCards();
    const players = ([0, 1, 2, 3] as PlayerId[]).map((id, index) =>
      player(id, cards.slice(index * 13, index * 13 + 13))
    );
    const discards = cards.slice(52);
    const context: GameContext = {
      players,
      table: {
        wall: [],
        discardZone: [...discards],
        discardRecords: discards.map((card, index) => ({
          playerId: (index % 4) as PlayerId,
          card,
        })),
        currentPhase: 'settlement',
        currentPlayer: 1,
        dealer: 2,
        turnCount: 56,
        tongXingZheng: new Set(),
      },
    };
    const settlement = { huPlayer: null, paymentType: 'liuju' } as SettlementResult;

    const rebuilt = buildNoShuffleWall(context, settlement);

    expect(rebuilt).not.toBeNull();
    expect(getNoShuffleStartingPlayer(context, settlement)).toBe(2);
    expect([...rebuilt!].reverse().slice(0, 13)).toEqual(players[2].hand);
  });

  it('同一玩家严格按照手牌、碰牌、杠牌、未被认领弃牌排列', () => {
    const remaining = allCards();
    const take = (count: number) => remaining.splice(0, count);
    const players = ([0, 1, 2, 3] as PlayerId[]).map(id => player(id, []));
    const winnerHand = take(10);
    const winnerPeng = take(3);
    const winnerGang = take(4);
    const winnerDiscards = take(2);
    const nextPlayerHand = take(5);
    players[1].hand = winnerHand;
    players[1].pengArea = winnerPeng;
    players[1].gangArea = [{ type: 'an', cards: winnerGang }];
    players[2].hand = nextPlayerHand;
    const context: GameContext = {
      players,
      table: {
        wall: remaining.reverse(),
        discardZone: [...winnerDiscards],
        discardRecords: winnerDiscards.map(card => ({ playerId: 1, card })),
        currentPhase: 'settlement', currentPlayer: 1, dealer: 0, turnCount: 0,
        tongXingZheng: new Set([1]),
      },
    };

    const rebuilt = buildNoShuffleWall(context, {
      huPlayer: 1, paymentType: 'zimo',
    } as SettlementResult);
    const drawOrder = [...rebuilt!].reverse();

    expect(drawOrder.slice(0, 10)).toEqual(winnerHand);
    expect(drawOrder.slice(10, 13)).toEqual(winnerPeng);
    expect(drawOrder.slice(13, 17)).toEqual(winnerGang);
    expect(drawOrder.slice(17, 19)).toEqual(winnerDiscards);
    expect(drawOrder.slice(19, 24)).toEqual(nextPlayerHand);
  });

  it('点炮胡已认领的胡牌张归入胡牌者序列且不丢牌', () => {
    const remaining = allCards();
    const take = (count: number) => remaining.splice(0, count);
    const players = ([0, 1, 2, 3] as PlayerId[]).map(id => player(id, []));
    players[0].hand = take(13);
    players[1].hand = take(12);
    const winningCard = take(1)[0]!;
    players[2].hand = take(13);
    players[3].hand = take(13);
    players[1].discardHistory = [winningCard];
    const context: GameContext = {
      players,
      table: {
        wall: remaining.reverse(), discardZone: [winningCard],
        discardRecords: [{ playerId: 1, card: winningCard, claimedBy: 0, huClaimedBy: [0], claimType: 'hu' }],
        currentPhase: 'settlement', currentPlayer: 0, dealer: 1, turnCount: 2,
        tongXingZheng: new Set(),
      },
    };

    const rebuilt = buildNoShuffleWall(context, {
      huPlayer: 0, paymentType: 'dianpao', dianPaoPlayer: 1, winningCard,
    } as SettlementResult);
    const drawOrder = [...rebuilt!].reverse();

    expect(drawOrder).toHaveLength(108);
    expect(drawOrder.slice(0, 14)).toEqual([...players[0].hand, winningCard]);
  });
});

function player(id: PlayerId, hand: ReturnType<typeof allCards>): PlayerState {
  return {
    id,
    hand,
    pengArea: [],
    gangArea: [],
    discardHistory: [],
    isTing: false,
    isBaoTing: false,
    hasBaoTing: false,
  };
}
