import { describe, expect, it } from 'vitest';
import { createPlayer } from '../Engine/core/table';
import type { Card } from '../Engine/types/card';
import type { GameContext, PlayerId } from '../Engine/types/game';
import { createPlayerGameView } from './playerView';

const wan3: Card = { suit: 'wan', rank: 3 };
const wan7: Card = { suit: 'wan', rank: 7 };
const tiao2: Card = { suit: 'tiao', rank: 2 };

function makeContext(): GameContext {
  const players = [createPlayer(0), createPlayer(1), createPlayer(2), createPlayer(3)];
  players[0].hand = [wan3, wan7];
  players[1].hand = [tiao2, tiao2, wan7];
  players[1].pengArea = [wan3, wan3, wan3];
  return {
    players,
    table: {
      wall: Array.from({ length: 30 }, () => wan3),
      discardZone: [wan7],
      discardRecords: [
        { playerId: 0, card: wan3, claimedBy: 1, claimType: 'peng' },
        { playerId: 0, card: wan7 },
      ],
      currentPhase: 'response',
      currentPlayer: 0,
      dealer: 2,
      turnCount: 6,
      lastDiscard: wan7,
      lastDrawn: undefined,
      tongXingZheng: new Set<PlayerId>(),
    },
  };
}

describe('createPlayerGameView', () => {
  it('仅向玩家暴露自己的暗牌，并隐藏结算前的种子', () => {
    const view = createPlayerGameView({
      context: makeContext(),
      playerId: 0,
      gameRevision: 4,
      revealedSeed: null,
    });

    expect(view.self.hand).toEqual([wan3, wan7]);
    expect(view.opponents).toHaveLength(3);
    expect(view.opponents.find(player => player.id === 1)).toMatchObject({
      handCount: 3,
      pengArea: [wan3, wan3, wan3],
    });
    expect(JSON.stringify(view.opponents)).not.toContain('"hand"');
    expect(view.revealedSeed).toBeNull();
  });

  it('公开弃牌区会排除已经被碰杠拿走的牌', () => {
    const view = createPlayerGameView({ context: makeContext(), playerId: 2, gameRevision: 1 });

    expect(view.discardPool).toEqual([wan7]);
    expect(view.discardRecords).toEqual(makeContext().table.discardRecords);
    expect(view.self.discardHistory).toEqual([]);
    expect(view.opponents.find(player => player.id === 0)?.discardHistory).toEqual([wan7]);
  });
});
