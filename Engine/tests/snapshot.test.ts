import { describe, expect, it } from 'vitest';
import { GameEngine, type AIController } from '../engine';
import { createDecisionSnapshot } from '../snapshot';
import { createPlayer } from '../core/table';
import type { Action } from '../types/action';
import type { Card } from '../types/card';
import type { DecisionSnapshot } from '../types/snapshot';
import type { GameContext, PlayerId } from '../types/game';

const wan3: Card = { suit: 'wan', rank: 3 };
const wan7: Card = { suit: 'wan', rank: 7 };
const tiao2: Card = { suit: 'tiao', rank: 2 };

function makeContext(): GameContext {
  const players = [createPlayer(0), createPlayer(1), createPlayer(2), createPlayer(3)];
  players[0].hand = [wan3, wan7];
  players[0].pengArea = [tiao2, tiao2, tiao2];
  players[0].discardHistory = [wan7];
  players[1].hand = [wan3, wan3, wan7];
  players[1].gangArea = [{ cards: [wan7, wan7, wan7, wan7], type: 'ming' }];
  players[1].discardHistory = [tiao2];
  players[1].isBaoTing = true;

  return {
    players,
    table: {
      wall: Array.from({ length: 42 }, () => wan3),
      discardZone: [wan7, tiao2],
      discardRecords: [
        { playerId: 0, card: wan7 },
        { playerId: 1, card: tiao2 },
      ],
      currentPhase: 'response',
      currentPlayer: 1,
      dealer: 2,
      turnCount: 8,
      lastDiscard: tiao2,
      lastDrawn: undefined,
      tongXingZheng: new Set<PlayerId>([1]),
    },
  };
}

describe('DecisionSnapshot', () => {
  it('只暴露决策玩家暗牌，并记录全桌公开信息', () => {
    const context = makeContext();

    const snapshot = createDecisionSnapshot(context, 0, [{ type: 'pass' }], 11);

    expect(snapshot).toMatchObject({
      snapshotVersion: 2,
      decisionId: 11,
      playerId: 0,
      dealer: 2,
      currentPlayer: 1,
      phase: 'response',
      turnCount: 8,
      wallRemaining: 42,
      self: {
        hand: [wan3, wan7],
        pengArea: [tiao2, tiao2, tiao2],
        hasTongXingZheng: false,
      },
      decisionContext: {
        kind: 'discard_response',
        discard: { playerId: 1, card: tiao2 },
      },
    });
    expect(snapshot.discardsByPlayer).toEqual({
      0: [wan7],
      1: [tiao2],
      2: [],
      3: [],
    });
    expect(snapshot.opponents[0]).toMatchObject({
      id: 1,
      handCount: 3,
      isBaoTing: true,
      hasTongXingZheng: true,
      gangArea: [{ cards: [wan7, wan7, wan7, wan7], type: 'ming' }],
    });
    expect(snapshot.opponents.every(player => !('hand' in player))).toBe(true);
    expect(snapshot.opponents.every(player => !('isTing' in player))).toBe(true);

    snapshot.self.hand.pop();
    expect(context.players[0].hand).toEqual([wan3, wan7]);
  });

  it('为碰、明杠和胡动作写明当前响应牌及来源玩家', () => {
    const snapshot = createDecisionSnapshot(makeContext(), 0, [
      { type: 'hu' },
      { type: 'ming_gang', discard: tiao2 },
      { type: 'peng', discard: tiao2 },
      { type: 'pass' },
    ], 12);

    expect(snapshot.availableActions).toEqual([
      { type: 'hu', card: tiao2, source: 'discard', fromPlayer: 1 },
      {
        type: 'ming_gang',
        discard: tiao2,
        respondingTo: { playerId: 1, card: tiao2 },
      },
      {
        type: 'peng',
        discard: tiao2,
        respondingTo: { playerId: 1, card: tiao2 },
      },
      { type: 'pass' },
    ]);
  });

  it('为自摸胡、暗杠和补杠动作记录对应牌', () => {
    const context = makeContext();
    context.table.currentPhase = 'discard';
    context.table.currentPlayer = 0;
    context.table.lastDiscard = undefined;
    context.table.lastDrawn = wan7;

    const snapshot = createDecisionSnapshot(context, 0, [
      { type: 'hu' },
      { type: 'an_gang', cards: [wan3, wan3, wan3, wan3] },
      { type: 'bu_gang', card: wan7 },
      { type: 'discard', card: wan3 },
      { type: 'bao_ting', card: wan3 },
    ], 13);

    expect(snapshot.decisionContext).toEqual({
      kind: 'self_turn',
      drawnCard: wan7,
    });
    expect(snapshot.availableActions).toEqual([
      { type: 'hu', card: wan7, source: 'self_draw' },
      { type: 'an_gang', cards: [wan3, wan3, wan3, wan3] },
      { type: 'bu_gang', card: wan7 },
      { type: 'discard', card: wan3 },
      { type: 'bao_ting', card: wan3 },
    ]);
  });

  it('先触发快照事件，再把同一份快照交给 AI', () => {
    const engine = new GameEngine();
    const sequence: string[] = [];
    let emittedSnapshot: DecisionSnapshot | undefined;
    let aiSnapshot: DecisionSnapshot | undefined;

    const ai: AIController = {
      onActionRequest(snapshot) {
        sequence.push('ai');
        aiSnapshot = snapshot;
        return snapshot.availableActions.find(action => action.type === 'discard') as Action;
      },
    };

    engine.on('decision:snapshot', event => {
      if (event.snapshot.playerId !== 0 || emittedSnapshot) return;
      sequence.push('event');
      emittedSnapshot = event.snapshot;
    });
    engine.setAI(0, ai);
    engine.start(0);

    expect(sequence.slice(0, 2)).toEqual(['event', 'ai']);
    expect(aiSnapshot).toBe(emittedSnapshot);
    expect(aiSnapshot?.self.hand).toHaveLength(14);
    expect(aiSnapshot?.turnCount).toBe(1);
  });

  it('人类动作请求携带刚触发的同一份快照', () => {
    const engine = new GameEngine();
    let emittedSnapshot: DecisionSnapshot | undefined;
    let requestSnapshot: DecisionSnapshot | undefined;
    let requestActions: Action[] | undefined;

    engine.on('decision:snapshot', event => {
      emittedSnapshot = event.snapshot;
    });
    engine.on('action:request', event => {
      requestSnapshot = event.snapshot;
      requestActions = event.available;
    });
    engine.start(0);

    expect(requestSnapshot).toBe(emittedSnapshot);
    expect(requestActions).toBe(requestSnapshot?.availableActions);
  });

  it('开局事件手牌不与引擎内部可变手牌共享引用', () => {
    const engine = new GameEngine();
    let startHand: Card[] | undefined;
    let discardAction: Action | undefined;

    engine.on('game:start', event => {
      startHand = event.hands[0];
    });
    engine.on('action:request', event => {
      if (event.player === 0 && !discardAction) {
        discardAction = event.available.find((action: Action) => action.type === 'discard');
      }
    });
    engine.start(0);

    const initialHand = startHand!.map(card => ({ ...card }));
    engine.play(0, discardAction!);

    expect(startHand).toEqual(initialHand);
    expect(startHand).toHaveLength(14);
    expect(engine.getPlayer(0).hand).toHaveLength(13);
  });

  it('响应阶段只有 pass 时不触发快照，并自动进入下家摸牌决策', () => {
    const engine = new GameEngine();
    const snapshots: DecisionSnapshot[] = [];
    let dealerAction: Action | undefined;

    engine.on('decision:snapshot', event => {
      snapshots.push(event.snapshot);
    });
    engine.on('action:request', event => {
      if (event.player === 0 && !dealerAction) {
        dealerAction = event.available.find((action: Action) => action.type === 'discard');
      }
    });
    engine.start(0);

    const discard = (dealerAction as Extract<Action, { type: 'discard' }>).card;
    const blocker: Card = discard.suit === 'wan' && discard.rank === 1
      ? { suit: 'wan', rank: 2 }
      : { suit: 'wan', rank: 1 };
    for (const id of [1, 2, 3] as PlayerId[]) {
      engine.getPlayer(id).hand = Array.from({ length: 13 }, () => blocker);
    }
    snapshots.length = 0;
    engine.play(0, dealerAction!);

    expect(snapshots).toHaveLength(1);
    expect(snapshots[0]).toMatchObject({
      playerId: 1,
      phase: 'discard',
      decisionContext: { kind: 'self_turn' },
    });
  });

  it('响应阶段只为具有实际选择的玩家触发快照', () => {
    const engine = new GameEngine();
    const snapshots: DecisionSnapshot[] = [];
    let dealerAction: Action | undefined;

    engine.on('decision:snapshot', event => {
      snapshots.push(event.snapshot);
    });
    engine.on('action:request', event => {
      if (event.player === 0 && !dealerAction) {
        dealerAction = event.available.find((action: Action) => action.type === 'discard');
      }
    });
    engine.start(0);

    const discard = (dealerAction as Extract<Action, { type: 'discard' }>).card;
    const blocker: Card = discard.suit === 'wan' && discard.rank === 1
      ? { suit: 'wan', rank: 2 }
      : { suit: 'wan', rank: 1 };
    engine.getPlayer(1).hand = [discard, discard, ...Array.from({ length: 11 }, () => blocker)];
    engine.getPlayer(2).hand = Array.from({ length: 13 }, () => blocker);
    engine.getPlayer(3).hand = Array.from({ length: 13 }, () => blocker);
    snapshots.length = 0;

    engine.play(0, dealerAction!);

    expect(snapshots).toHaveLength(1);
    expect(snapshots[0]).toMatchObject({
      playerId: 1,
      phase: 'response',
      decisionContext: {
        kind: 'discard_response',
        discard: { playerId: 0, card: discard },
      },
    });
    expect(snapshots[0].availableActions.map(action => action.type)).toEqual(['hu', 'peng', 'pass']);
  });
});
