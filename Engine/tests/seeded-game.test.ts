import { describe, expect, it } from 'vitest';
import { GameEngine } from '../engine';
import type { Action } from '../types/action';
import { allCards, type Card } from '../types/card';
import type { GameStartEvent } from '../types/event';
import type { PlayerId } from '../types/game';

function start(seed: number, humanSeat: 1 | 2 | 3 | 4) {
  const engine = new GameEngine();
  let event: GameStartEvent | undefined;
  engine.on('game:start', value => { event = value; });
  engine.start({ seed, humanSeat });
  return { engine, event: event! };
}

describe('可复现开局', () => {
  it('相同座次和种子产生相同庄家、手牌与牌墙', () => {
    const first = start(20260817, 3);
    const second = start(20260817, 3);

    expect(second.event).toEqual(first.event);
    expect(second.engine.getContext().table.wall).toEqual(first.engine.getContext().table.wall);
  });

  it('绝对庄家由种子决定，玩家座次只改变相对玩家编号', () => {
    const firstSeat = start(7, 1);
    const thirdSeat = start(7, 3);

    expect(thirdSeat.event.dealerSeat).toBe(firstSeat.event.dealerSeat);
    expect(thirdSeat.event.dealer).toBe(
      ((thirdSeat.event.dealerSeat - thirdSeat.event.humanSeat + 4) % 4) as PlayerId,
    );
  });

  it('按庄家起手执行三轮每人四张、每人一张、庄家一张的 17 次发牌', () => {
    const engine = new GameEngine();
    let event: GameStartEvent | undefined;
    engine.on('game:start', value => { event = value; });
    const wall = allCards();
    engine.start({ seed: 1, humanSeat: 1, wall });

    expect(event!.dealSteps).toHaveLength(17);
    expect(event!.dealSteps.slice(0, 12).every(step => step.cards.length === 4)).toBe(true);
    expect(event!.dealSteps.slice(12).every(step => step.cards.length === 1)).toBe(true);
    expect(event!.dealSteps[0].playerId).toBe(event!.dealer);
    expect(event!.dealSteps[0].cards[0]).toEqual(wall.at(-1));
    expect(event!.dealSteps.at(-1)?.playerId).toBe(event!.dealer);
  });

  it('固定牌墙续局时可以指定上一局胡牌者坐庄', () => {
    const engine = new GameEngine();
    let event: GameStartEvent | undefined;
    engine.on('game:start', value => { event = value; });
    const wall = allCards();
    engine.start({ seed: 99, humanSeat: 1, wall, dealer: 2 });

    expect(event!.dealer).toBe(2);
    expect(event!.dealSteps[0].playerId).toBe(2);
    expect(event!.dealSteps[0].cards[0]).toEqual(wall.at(-1));
  });

  it('报听动作同时打出所选首牌，不额外摸牌', () => {
    const { engine } = start(1, 1);
    const tong5: Card = { suit: 'tong', rank: 5 };
    const player = engine.getPlayer(0);
    player.hand = [
      { suit: 'wan', rank: 1 }, { suit: 'wan', rank: 2 }, { suit: 'wan', rank: 3 },
      { suit: 'wan', rank: 4 }, { suit: 'wan', rank: 5 }, { suit: 'wan', rank: 6 },
      { suit: 'wan', rank: 7 }, { suit: 'wan', rank: 8 }, { suit: 'wan', rank: 9 },
      { suit: 'tiao', rank: 1 }, { suit: 'tiao', rank: 2 }, { suit: 'tiao', rank: 3 },
      tong5, tong5,
    ];
    player.discardHistory = [];
    player.pengArea = [];
    player.gangArea = [];
    const table = engine.getContext().table;
    table.currentPlayer = 0;
    table.currentPhase = 'discard';
    table.lastDrawn = undefined;
    for (const id of [1, 2, 3] as PlayerId[]) {
      engine.getPlayer(id).hand = Array.from({ length: 13 }, () => ({ suit: 'wan', rank: 9 } as Card));
    }

    let available: Action[] = [];
    engine.on('action:request', event => {
      if (event.player === 0) available = event.available;
    });
    const action: Action = { type: 'bao_ting', card: tong5 };
    engine.play(0, action);

    expect(player.isBaoTing).toBe(true);
    expect(player.hasBaoTing).toBe(true);
    expect(player.hand).toHaveLength(13);
    expect(player.discardHistory).toEqual([tong5]);
    expect(table.discardRecords).toContainEqual({ playerId: 0, card: tong5, afterMeld: false });
    expect(available).not.toContainEqual(action);
  });
});
