import { describe, expect, it } from 'vitest';
import { GameEngine } from '@engine/engine';
import type { ActionRequestEvent } from '@engine/types/event';
import type { PlayerId } from '@engine/types/game';
import { createPlayerDecisionConfigs } from '../agent/config';
import {
  applyLocalRoundCommand,
  clearLocalRound,
  loadLocalRound,
  LOCAL_ROUND_STORAGE_KEY,
  replayLocalRound,
  saveLocalRound,
  type LocalRoundSnapshot,
} from './localRoundSnapshot';

function snapshot(sessionId = 'round'): LocalRoundSnapshot {
  const start = { seed: 53, humanSeat: 1, dealer: 0 } as const;
  return {
    version: 1, sessionId, start, commands: [],
    options: { ...start, scoringRules: {}, chickenRules: {} },
    playerDecisionConfigs: createPlayerDecisionConfigs(() => 'balanced', undefined, undefined),
    trusteeship: false,
  };
}

function memoryStorage(): Storage {
  const values = new Map<string, string>();
  return {
    get length() { return values.size; },
    key: index => [...values.keys()][index] ?? null,
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => { values.set(key, value); },
    removeItem: key => { values.delete(key); },
    clear: () => { values.clear(); },
  };
}

describe('单机续局快照', () => {
  it('覆盖同一槽位，旧牌局无法写回已经清除或被替换的快照', () => {
    const storage = memoryStorage();
    const round = snapshot();
    saveLocalRound(storage, round, true);
    round.trusteeship = true;
    saveLocalRound(storage, round);
    expect(storage.length).toBe(1);
    expect(loadLocalRound(storage)).toEqual(round);

    const next = snapshot('new-round');
    saveLocalRound(storage, next, true);
    saveLocalRound(storage, round);
    clearLocalRound(storage, round.sessionId);
    expect(loadLocalRound(storage)).toEqual(next);
    clearLocalRound(storage, next.sessionId);
    saveLocalRound(storage, next);
    expect(loadLocalRound(storage)).toBeUndefined();

    storage.setItem(LOCAL_ROUND_STORAGE_KEY, '{broken');
    expect(loadLocalRound(storage)).toBeUndefined();
    expect(storage.length).toBe(0);
  });

  it('重放已确认的换牌和摸打后，牌墙、手牌及待操作请求一致', () => {
    const round = snapshot();
    round.options.openingExchange = { mode: 'equal', count: 3, sameSuit: false, source: 'wall' };
    const live = new GameEngine(round.options);
    const liveRequests = new Map<PlayerId, ActionRequestEvent>();
    live.on('action:request', (event: ActionRequestEvent) => liveRequests.set(event.player, event));
    live.start(round.start);

    function acceptNext() {
      const request = liveRequests.values().next().value!;
      liveRequests.delete(request.player);
      const action = request.available.find(choice => choice.type === 'pass' || choice.type === 'discard') ?? request.available[0];
      const command = { type: 'play', playerId: request.player, action } as const;
      expect(applyLocalRoundCommand(live, command).accepted).toBe(true);
      round.commands.push(command);
    }
    function expectReplayToMatch() {
      const restored = new GameEngine(round.options);
      const restoredRequests = new Map<PlayerId, ActionRequestEvent>();
      restored.on('action:request', (event: ActionRequestEvent) => restoredRequests.set(event.player, event));
      replayLocalRound(restored, JSON.parse(JSON.stringify(round)), command => restoredRequests.delete(command.playerId), () => {});
      expect(restored.getContext()).toEqual(live.getContext());
      expect(restoredRequests).toEqual(liveRequests);
    }

    acceptNext();
    acceptNext();
    expectReplayToMatch();
    for (let i = 0; i < 9; i++) acceptNext();
    expectReplayToMatch();
  });
});
