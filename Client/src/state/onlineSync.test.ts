import { describe, expect, it } from 'vitest';
import type { Card } from '@engine/types/card';
import type { PlayerId, SettlementResult } from '@engine/types/game';
import type { PlayerGameView } from '../../../Server/protocol';
import { createInitialState, gameReducer } from './gameReducer';

const wan2: Card = { suit: 'wan', rank: 2 };
const wan8: Card = { suit: 'wan', rank: 8 };
const tiao3: Card = { suit: 'tiao', rank: 3 };

function onlineView(): PlayerGameView {
  return {
    gameRevision: 8,
    selfPlayerId: 2,
    dealer: 1,
    currentPlayer: 2,
    phase: 'discard',
    turnCount: 4,
    wallRemaining: 61,
    self: {
      id: 2,
      hand: [wan8, tiao3, wan2],
      pengArea: [],
      gangArea: [],
      discardHistory: [],
      isBaoTing: false,
      hasBaoTing: false,
      hasTongXingZheng: false,
    },
    opponents: ([0, 1, 3] as const).map(id => ({
      id,
      handCount: 13,
      pengArea: [],
      gangArea: [],
      discardHistory: [],
      isBaoTing: false,
      hasBaoTing: false,
      hasTongXingZheng: false,
    })),
    discardPool: [],
    lastDiscard: null,
    lastDrawn: { playerId: 2, card: tiao3 },
    pendingDecision: {
      decisionId: 19,
      phase: 'discard',
      context: { kind: 'self_turn', drawnCard: tiao3 },
      availableActions: [{ type: 'discard', card: wan2 }],
    },
    settlement: null,
    revealedSeed: null,
  };
}

describe('ONLINE_SYNC', () => {
  it('同步前收到同名弃牌事件时使用下一个槽位', () => {
    const view = onlineView();
    view.self.discardHistory = [wan2];
    const state = gameReducer(createInitialState(), { type: 'ONLINE_SYNC', view });
    const logged = gameReducer(state, {
      type: 'LOG_EVENT', player: 2, action: 'discard', card: wan2, beforeOnlineSync: true,
    });
    expect(logged.logEntries.at(-1)?.discardPoolIndex).toBe(1);
    expect(logged.players[2].discards).toEqual([wan2]);
  });

  it('重连补摸与杠后响应时恢复同一组牌，不重复播放飞牌', () => {
    const view = onlineView();
    view.activeKong = { player: 2, fromPlayer: 0, gangType: 'ming', card: wan8 };
    const held = gameReducer(createInitialState(), { type: 'ONLINE_SYNC', view });
    expect(held.activeKong).toMatchObject({ player: 2, sourcePlayer: 0, gangType: 'ming', card: wan8 });
    const response = gameReducer(held, { type: 'ONLINE_SYNC', view: { ...view, phase: 'response', gameRevision: 9 } });
    expect(response.activeKong).toBe(held.activeKong);
    expect(gameReducer(response, { type: 'ONLINE_SYNC', view: { ...view, currentPlayer: 3, activeKong: null } }).activeKong).toBeNull();
  });
  it('重连后保留全桌弃牌和被碰杠记录，用于计算自己的鸡分', () => {
    const view = onlineView();
    view.discardRecords = [{ playerId: 0, card: wan2, claimedBy: 2, claimType: 'peng' }];
    const state = gameReducer(createInitialState(), { type: 'ONLINE_SYNC', view });
    expect(state.publicDiscardRecords).toEqual(view.discardRecords);
  });
  it('重连时从服务器恢复公开报听标记', () => {
    const view = onlineView();
    view.opponents[0].isBaoTing = true;
    view.self.isBaoTing = true;
    const state = gameReducer(createInitialState(), {type:'ONLINE_SYNC',view});
    expect(state.players[0].isBaoTing).toBe(true);
    expect(state.players[2].isBaoTing).toBe(true);
    expect(state.players[1].isBaoTing).toBe(false);
  });
  it('切换到服务器分配的本人座位，并把刚摸牌独立放到最右侧', () => {
    const state = gameReducer(createInitialState(), { type: 'ONLINE_SYNC', view: onlineView() });

    expect(state.selfPlayerId).toBe(2);
    expect(state.players.find(player => player.id === 2)).toMatchObject({
      name: '你',
      isHuman: true,
      hand: [wan2, wan8, tiao3],
    });
    expect(state.lastDrawnIndex).toBe(2);
    expect(state.waitingForHuman).toBe(true);
    expect(state.promptMode).toBe('discard');
  });

  it('结算同步后公开其他玩家的最终手牌', () => {
    const view = onlineView();
    const opponentHand = [wan2, tiao3];
    view.phase = 'settlement';
    view.settlement = {
      playerCards: ([0, 1, 2, 3] as PlayerId[]).reduce((cards, id) => {
        cards[id] = {
          id,
          hand: id === 1 ? opponentHand : [],
          pengArea: [],
          gangArea: [],
          revealedJi: [],
        };
        return cards;
      }, {} as SettlementResult['playerCards']),
    } as SettlementResult;

    const state = gameReducer(createInitialState(), { type: 'ONLINE_SYNC', view });

    expect(state.players.find(player => player.id === 1)?.hand).toEqual(opponentHand);
    expect(state.players.find(player => player.id === 1)?.handCount).toBe(2);
  });
});
