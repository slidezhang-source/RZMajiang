import { afterEach, describe, expect, it, vi } from 'vitest';
import type { DecisionRequiredPayload, RoomStateView, ServerMessageEnvelope } from './protocol';
import { GameRoom, type RoomConnection } from './GameRoom';
import { GameSession } from './GameSession';
import { DEFAULT_CHICKEN_RULES } from '../Engine/config/chicken';
import { createScoringRules } from '../Engine/config/scoring';

class FakeConnection implements RoomConnection {
  readonly messages: ServerMessageEnvelope[] = [];
  constructor(readonly id: string) {}
  send(message: ServerMessageEnvelope): void {
    this.messages.push(structuredClone(message));
  }
  latest(type: ServerMessageEnvelope['type']): ServerMessageEnvelope | undefined {
    return this.messages.findLast(message => message.type === type);
  }
}

function createStartedRoom() {
  const connections = [0, 1, 2, 3].map(id => new FakeConnection(`connection-${id}`));
  const room = new GameRoom('ABC234', connections[0], '房主', {
    decisionTimeoutMs: 60_000,
    disconnectGraceMs: 0,
  });
  room.announceHostBinding();
  room.join(connections[1], '玩家B');
  room.join(connections[2], '玩家C');
  room.join(connections[3], '玩家D');
  for (const playerId of [0, 1, 2, 3] as const) room.setReady(playerId, true);
  room.startGame(0);
  return { room, connections };
}

describe('GameRoom', () => {
  afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });

  function offerSixWan(control: 'bot' | 'human', profile: 'conservative' | 'balanced') {
    vi.useFakeTimers();
    const host = new FakeConnection('host');
    const responder = new FakeConnection('responder');
    const room = new GameRoom('PASS07', host, '房主', { decisionTimeoutMs: 60_000 });
    room.join(new FakeConnection('next'), '下家');
    room.setReady(1, true);
    if (control === 'bot') {
      room.addBot(0, profile);
    } else {
      room.join(responder, '对家');
      room.setSeatStrategy(2, 2, profile);
      room.setReady(2, true);
    }
    room.addBot(0);
    const start = GameSession.prototype.start;
    vi.spyOn(GameSession.prototype, 'start').mockImplementationOnce(function (this: GameSession) {
      start.call(this, 7);
    });
    room.startGame(0);
    const game = room['game']!;
    const fallback = vi.spyOn(game, 'submitFallback');
    const decisionId = game.getPendingDecision(0)!.decisionId;
    expect(room.submitAction(0, 'discard-six', {
      decisionId, action: { type: 'discard', card: { suit: 'wan', rank: 6 } },
    }).accepted).toBe(true);
    const pending = game.getPendingDecision(2)!;
    expect(pending.availableActions.map(a => a.type)).toEqual(['peng', 'pass']);
    return { room, game, responder, fallback, pending };
  }

  it('保守 bot 在微任务中过六万且不占用节奏', async () => {
    const { room, game, pending, fallback } = offerSixWan('bot', 'conservative');
    await Promise.resolve();
    expect(fallback).toHaveBeenCalledWith(2, pending.decisionId, 'conservative');
    expect(game.getPendingDecision(1)?.phase).toBe('discard');
    expect(room['nextBotTime']).toBe(0);
  });

  it('均衡 bot 在第 500ms 碰六万', async () => {
    const { room, game, fallback } = offerSixWan('bot', 'balanced');
    expect(room['nextBotTime']).toBe(Date.now() + 500);
    await vi.advanceTimersByTimeAsync(499);
    expect(fallback).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(game.getPendingDecision(2)?.phase).toBe('discard');
  });

  it('真人可碰可过的窗口持续完整 60000ms', async () => {
    const { responder, fallback, pending } = offerSixWan('human', 'conservative');
    expect(responder.latest('decision_required')?.payload).toMatchObject({ deadline: Date.now() + 60_000 });
    await vi.advanceTimersByTimeAsync(59999);
    expect(fallback).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(fallback).toHaveBeenCalledWith(2, pending.decisionId, 'conservative');
  });

  it('关闭托管时收回微任务中的过并重发真人决策', async () => {
    const { room, game, responder, fallback, pending } = offerSixWan('human', 'conservative');
    room.setTrusteeship(2, true);
    const before = responder.messages.length;
    room.setTrusteeship(2, false);
    await vi.advanceTimersByTimeAsync(500);
    expect(fallback).not.toHaveBeenCalled();
    expect(game.getPendingDecision(2)?.decisionId).toBe(pending.decisionId);
    expect(responder.messages.slice(before).some(m => m.type === 'decision_required')).toBe(true);
  });

  it('下发与结算引擎一致的配置，开局后鸡牌只含当前牌墙花色', () => {
    vi.useFakeTimers();
    const host = new FakeConnection('configured-host');
    const scoringRules = createScoringRules({ patternScores: { da_dui_zi: 37 } });
    const room = new GameRoom('RULE01', host, '房主', {
      scoringRules,
      chickenRules: { enabled: { fanPaiJi: false } },
    });
    room.announceHostBinding();
    expect(host.latest('room_state')?.payload).toMatchObject({
      scoringRules,
      chickenRules: { enabled: { fanPaiJi: false } },
    });
    room.setGameRules(0, { mode: 'two', missingSuit: false, allowedSuits: ['wan', 'tiao'] });
    room.addBot(0);
    room.startGame(0);

    const view = host.latest('room_state')!.payload as RoomStateView;
    const actual = room['game']!.getRuleConfiguration();
    expect(view.scoringRules).toEqual(actual.scoringRules);
    expect(view.chickenRules).toEqual(actual.chickenRules);
    expect(view.scoringRules.patternScores.da_dui_zi).toBe(37);
    expect(view.chickenRules.changJiCards).toEqual([DEFAULT_CHICKEN_RULES.changJiCards[0]]);
  });

  it('为四个座位发送各自的公平视图', () => {
    const { connections } = createStartedRoom();

    for (const [playerId, connection] of connections.entries()) {
      const sync = connection.latest('state_sync');
      expect(sync).toBeDefined();
      const payload = sync!.payload as Record<string, unknown>;
      expect(payload.selfPlayerId).toBe(playerId);
      expect((payload.self as { hand: unknown[] }).hand).toHaveLength(playerId === (payload.dealer as number) ? 14 : 13);
      expect(JSON.stringify(payload.opponents)).not.toContain('"hand"');
      expect(payload.revealedSeed).toBeNull();
    }
  });

  it('按 commandId 幂等处理动作，重复命令不会再次推进引擎', () => {
    const { room, connections } = createStartedRoom();
    const decisionConnection = connections.find(connection => connection.latest('decision_required'))!;
    const required = decisionConnection.latest('decision_required')!.payload as DecisionRequiredPayload;
    const playerId = required.snapshot.playerId;
    const action = required.snapshot.availableActions[0]!;
    const payload = {
      decisionId: required.snapshot.decisionId,
      observedGameRevision: decisionConnection.latest('decision_required')!.gameRevision,
      action,
    };

    const first = room.submitAction(playerId, 'same-command', payload);
    const revisionAfterFirst = decisionConnection.latest('state_sync')!.gameRevision;
    const duplicate = room.submitAction(playerId, 'same-command', payload);

    expect(first.accepted).toBe(true);
    expect(duplicate).toMatchObject({ accepted: true, duplicate: true });
    expect(decisionConnection.latest('state_sync')!.gameRevision).toBe(revisionAfterFirst);
  });

  it('拒绝由错误座位提交其他玩家的决策', () => {
    const { room, connections } = createStartedRoom();
    const required = connections
      .map(connection => connection.latest('decision_required'))
      .find(Boolean)!.payload as DecisionRequiredPayload;
    const wrongPlayer = ((required.snapshot.playerId + 1) % 4) as 0 | 1 | 2 | 3;

    const result = room.submitAction(wrongPlayer, 'forged-command', {
      decisionId: required.snapshot.decisionId,
      action: required.snapshot.availableActions[0]!,
    });

    expect(result).toEqual(expect.objectContaining({ accepted: false, reason: 'illegal_action' }));
  });

  it('当前决策玩家断线后会在宽限期结束时自动执行兜底动作', async () => {
    vi.useFakeTimers();
    const { room, connections } = createStartedRoom();
    const decisionConnection = connections.find(connection => connection.latest('decision_required'))!;
    const revisionBefore = decisionConnection.latest('state_sync')!.gameRevision!;

    room.disconnect(decisionConnection.id);
    await vi.advanceTimersByTimeAsync(0);

    const revisions = connections
      .flatMap(connection => connection.messages)
      .filter(message => message.type === 'state_sync')
      .map(message => message.gameRevision ?? 0);
    expect(Math.max(...revisions)).toBeGreaterThan(revisionBefore);
  });

  it('按房间节奏托管，取消后交还决策，结算只计入房间一次', async () => {
    vi.useFakeTimers();
    const host = new FakeConnection('host');
    const room = new GameRoom('PACE01', host, '房主');
    for (let i = 0; i < 3; i++) room.addBot(0, 'conservative');
    room.setAIInterval(0, 800);
    room.setReady(0, true);
    room.startGame(0);
    expect(() => room.setAIInterval(0, 0)).toThrow();
    room.setTrusteeship(0, true);
    room.setTrusteeship(0, false);
    room.setTrusteeship(0, true);
    const discards = () => host.messages.filter(m => m.type === 'game_event' && (m.payload as {type:string}).type === 'discard');
    await vi.advanceTimersByTimeAsync(799);
    expect(discards()).toHaveLength(0);
    for (let i = 0; i < 300 && room.getStatus() === 'playing'; i++) await vi.advanceTimersByTimeAsync(800);
    expect(discards().length).toBeGreaterThan(0);
    expect(room.getStatus()).toBe('settled');
    room.requestSync(0);
    const view = host.latest('room_state')!.payload as RoomStateView;
    expect(view.aiActionIntervalMs).toBe(800);
    expect(view.scoreLedger?.games).toHaveLength(1);
  });

  it('仅要求非房主准备，新增人机默认使用均衡策略', () => {
    const host = new FakeConnection('host');
    const guest = new FakeConnection('guest');
    const room = new GameRoom('READY1', host, '房主');
    room.join(guest, '玩家B');
    room.addBot(0);
    room.addBot(0);
    const waiting = host.latest('room_state')!.payload as RoomStateView;
    expect(waiting.seats.every(seat => seat?.strategy === 'balanced')).toBe(true);
    expect(waiting.seats[0]?.ready).toBe(false);
    expect(() => room.startGame(0)).toThrow('其他玩家准备后才能开始');
    room.setReady(1, true);
    room.startGame(0);
    expect(room.getStatus()).toBe('playing');
  });

  it('房主可以添加三个人机、分别配置策略并直接开始游戏', async () => {
    const host = new FakeConnection('host');
    const room = new GameRoom('BOT234', host, '房主');
    room.setAIInterval(0, 0);
    room.announceHostBinding();

    room.addBot(0, 'conservative');
    room.addBot(0, 'balanced');
    room.addBot(0, 'high_variance');
    room.setSeatStrategy(0, 1, 'high_variance');
    room.setReady(0, true);

    const waiting = host.latest('room_state')!.payload as RoomStateView;
    expect(waiting.seats.slice(1).map(seat => seat?.control)).toEqual(['bot', 'bot', 'bot']);
    expect(waiting.seats.slice(1).map(seat => seat?.strategy)).toEqual([
      'high_variance', 'balanced', 'high_variance',
    ]);
    expect(waiting.seats.slice(1).every(seat => seat?.ready)).toBe(true);

    expect(() => room.startGame(0)).not.toThrow();
    expect((host.latest('room_state')!.payload as RoomStateView).status).toBe('playing');
    await vi.waitFor(() => expect(host.latest('decision_required')).toBeDefined());
  });

  it('开局后锁定人机策略，但真人仍可修改自己的托管策略', () => {
    const host = new FakeConnection('host');
    const room = new GameRoom('BOT236', host, '房主');
    room.announceHostBinding();
    room.addBot(0, 'conservative');
    room.addBot(0, 'balanced');
    room.addBot(0, 'high_variance');
    room.setReady(0, true);
    room.startGame(0);

    room.setSeatStrategy(0, 0, 'balanced');
    const ownView = host.latest('room_state')!.payload as RoomStateView;
    expect(ownView.seats[0]?.strategy).toBe('balanced');
    expect(() => room.setSeatStrategy(0, 1, 'high_variance')).toThrow('牌局开始后不能调整人机玩家');
  });

  it('非房主不能添加或管理人机玩家', () => {
    const host = new FakeConnection('host');
    const guest = new FakeConnection('guest');
    const room = new GameRoom('BOT235', host, '房主');
    room.announceHostBinding();
    room.join(guest, '玩家B');
    room.addBot(0, 'conservative');

    expect(() => room.addBot(1, 'balanced')).toThrow('只有房主可以管理人机玩家');
    expect(() => room.setSeatStrategy(1, 2, 'balanced')).toThrow('只有房主可以管理人机玩家');
    expect(() => room.removeBot(1, 2)).toThrow('只有房主可以管理人机玩家');
  });
});
