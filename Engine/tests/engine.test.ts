import { describe, expect, it } from 'vitest';
import { GameEngine } from '../engine';
import type { Action } from '../types/action';
import type { Card } from '../types/card';
import type { PlayerId, SettlementResult } from '../types/game';

const wan7: Card = { suit: 'wan', rank: 7 };
const tiao2: Card = { suit: 'tiao', rank: 2 };
const tiao1: Card = { suit: 'tiao', rank: 1 };
const w = (rank: number): Card => ({ suit: 'wan', rank });
const t = (rank: number): Card => ({ suit: 'tiao', rank });
const T = (rank: number): Card => ({ suit: 'tong', rank });

describe('GameEngine', () => {
  it('搓牌只在本人出牌阶段交换牌墙最近目标牌并重新计算决策', () => {
    const engine = new GameEngine();
    engine.start(0);
    const context = engine.getContext();
    const player = engine.getPlayer(0);
    player.hand = [w(1),w(2),w(3),w(4),w(5),w(6),w(7),w(8),w(9),t(2),t(3),T(4),T(5),T(6)];
    context.table.currentPhase = 'discard';
    context.table.currentPlayer = 0;
    context.table.lastDrawn = w(1);
    context.table.wall = [T(8), w(9), T(8)];
    let refreshed: import('../types/snapshot').DecisionSnapshot | undefined;
    engine.on('action:request', event => { if (event.player === 0) refreshed = event.snapshot; });

    expect(engine.debugSwapHandCard(1, w(1), T(8))).toMatchObject({ accepted: false, reason: 'wrong_player' });
    expect(engine.debugSwapHandCard(0, w(1), t(9))).toMatchObject({ accepted: false, reason: 'illegal_action' });
    expect(engine.debugSwapHandCard(0, w(1), T(8), true)).toEqual({ accepted: true });

    expect(context.table.wall).toEqual([T(8), w(9), w(1)]);
    expect(player.hand.some(card => card.suit === 'tong' && card.rank === 8)).toBe(true);
    expect(context.table.lastDrawn).toEqual(T(8));
    expect(refreshed?.self.hand).toEqual(player.hand);
    expect(refreshed?.availableActions.some(action => action.type === 'discard' && action.card.suit === 'tong' && action.card.rank === 8)).toBe(true);

    context.table.currentPhase = 'response';
    expect(engine.debugSwapHandCard(0, w(2), T(8))).toMatchObject({ accepted: false, reason: 'invalid_phase' });
  });

  it('闲家第一次摸牌自摸计天胡，未摸牌前点炮胡计地胡', () => {
    const complete = [w(3),w(4),w(5),t(9),t(9),t(9),T(2),T(2),T(2),T(3),T(3),T(3),T(4),T(4)];
    const makeResult = (selfDraw: boolean, drawCount = selfDraw ? 1 : 0) => {
      const engine = new GameEngine();
      engine.start({ humanSeat: 1, seed: 8, dealer: 0 });
      const context = engine.getContext();
      engine.getPlayer(1).hand = selfDraw ? [...complete] : complete.slice(0, -1);
      context.table.lastDrawn = selfDraw ? t(9) : undefined;
      context.table.lastDiscard = selfDraw ? undefined : T(4);
      context.table.wall = [t(2)];
      if (!selfDraw) {
        engine.getPlayer(0).discardHistory = [T(4)];
        context.table.discardRecords = [{ playerId: 0, card: T(4) }];
      }
      (engine as unknown as { drawCounts: Record<PlayerId, number> }).drawCounts[1] = drawCount;
      let result: SettlementResult | undefined;
      engine.on('settlement', event => { result = event.result; });
      (engine as unknown as { doSettlement: (ids: PlayerId[], source: PlayerId | undefined, selfDraw: boolean) => void })
        .doSettlement([1], selfDraw ? undefined : 0, selfDraw);
      return result!;
    };

    expect(makeResult(true).patterns).toContain('tian_hu');
    expect(makeResult(true).patterns).not.toContain('di_hu');
    expect(makeResult(false).patterns).toContain('di_hu');
    expect(makeResult(false).patterns).not.toContain('tian_hu');
    expect(makeResult(true, 2).patterns).not.toContain('tian_hu');
    expect(makeResult(false, 1).patterns).not.toContain('di_hu');
  });

  it('点炮胡的首张常鸡归胡牌者并按责任鸡向点炮者收分', () => {
    const engine = new GameEngine();
    engine.start({ humanSeat: 1, seed: 9, dealer: 0 });
    const waiting = [w(1),w(2),w(3),w(4),w(5),w(6),w(7),w(8),w(9),T(6),T(7),t(5),t(5)];
    for (const id of [0,1,2,3] as PlayerId[]) engine.getPlayer(id).hand = [...waiting];
    engine.getPlayer(0).discardHistory = [T(8)];
    const context = engine.getContext();
    context.table.lastDiscard = T(8);
    context.table.discardRecords = [{ playerId: 0, card: T(8) }];
    context.table.wall = [t(2)];
    (engine as unknown as { drawCounts: Record<PlayerId, number> }).drawCounts[1] = 1;
    let result: SettlementResult | undefined;
    let responsibilityClaim: string | undefined;
    engine.on('responsibility_ji', event => { responsibilityClaim = event.claimType; });
    engine.on('settlement', event => { result = event.result; });

    (engine as unknown as { doSettlement: (ids: PlayerId[], source: PlayerId, selfDraw: boolean) => void })
      .doSettlement([1], 0, false);

    expect(responsibilityClaim).toBe('hu');
    expect(context.table.discardRecords[0]).toMatchObject({ claimedBy: 1, huClaimedBy: [1], claimType: 'hu' });
    expect(result!.playerCards[0].revealedJi).toEqual([]);
    expect(result!.playerCards[1].hand.filter(card => card.suit === 'tong' && card.rank === 8)).toHaveLength(1);
    expect(result!.scoreBreakdowns[1].ji).toBe(8);
    expect(result!.scoreBreakdowns[0].ji).toBe(-4);
    expect(result!.scoreBreakdowns[2].ji).toBe(-2);
    expect(result!.scoreBreakdowns[3].ji).toBe(-2);
  });

  it('明确返回动作是否被引擎接受', () => {
    const engine = new GameEngine();
    let available: import('../types/action').Action[] = [];
    engine.on('action:request', event => {
      if (event.player === 0) available = event.available;
    });
    engine.start(0);
    const discard = available.find(action => action.type === 'discard');

    expect(discard).toBeDefined();
    expect(engine.play(1, discard!)).toEqual({ accepted: false, reason: 'wrong_player' });
    expect(engine.play(0, discard!)).toEqual({ accepted: true });
  });

  it('先处理胡牌玩家，再请求其他玩家碰杠，避免牌局卡在响应阶段', () => {
    const engine = new GameEngine();
    engine.start(3);
    const context = engine.getContext();
    const discard = w(5);
    context.table.currentPhase = 'response';
    context.table.currentPlayer = 3;
    context.table.lastDiscard = discard;
    context.table.wall = [tiao2];
    engine.getPlayer(0).hand = [discard, discard, ...Array.from({ length: 11 }, () => tiao2)];
    engine.getPlayer(1).hand = [
      w(1), w(1), w(1), w(2), w(2), w(2),
      w(3), w(3), w(3), w(4), w(4), w(4), w(5),
    ];
    engine.getPlayer(2).hand = Array.from({ length: 13 }, () => tiao2);

    const requests: Array<{ player: PlayerId; actions: string[] }> = [];
    engine.on('action:request', event => {
      requests.push({ player: event.player, actions: event.available.map((action: Action) => action.type) });
    });

    (engine as unknown as { askResponses: (playerId: PlayerId) => void }).askResponses(3);

    expect(requests).toEqual([{ player: 1, actions: ['hu', 'pass'] }]);

    engine.play(1, { type: 'pass' });

    expect(requests).toEqual([
      { player: 1, actions: ['hu', 'pass'] },
      { player: 0, actions: ['peng', 'pass'] },
    ]);

    expect(engine.play(0, { type: 'pass' })).toEqual({ accepted: true });
    const discardRequest = requests.at(-1);
    expect(discardRequest?.player).toBe(0);
    expect(discardRequest?.actions).toContain('discard');
  });

  it('同一玩家既能胡又能碰时同时提供两个动作', () => {
    const engine = new GameEngine();
    engine.start(1);
    const context = engine.getContext();
    const discard = { suit: 'tiao' as const, rank: 8 };
    const player = engine.getPlayer(0);
    context.table.currentPhase = 'response';
    context.table.currentPlayer = 2;
    context.table.lastDiscard = discard;
    context.table.wall = [tiao2];
    player.hand = [
      { suit: 'tiao', rank: 7 }, discard, discard, { suit: 'tiao', rank: 9 },
    ];
    player.pengArea = [w(8), w(8), w(8), { suit: 'tong', rank: 7 }, { suit: 'tong', rank: 7 }, { suit: 'tong', rank: 7 }];
    player.gangArea = [{ type: 'ming', cards: [w(9), w(9), w(9), w(9)], fromPlayer: 3 }];
    engine.getPlayer(1).hand = Array.from({ length: 13 }, () => tiao2);
    engine.getPlayer(3).hand = Array.from({ length: 13 }, () => tiao2);

    let actions: string[] = [];
    engine.on('action:request', event => {
      if (event.player === 0) actions = event.available.map((action: Action) => action.type);
    });

    (engine as unknown as { askResponses: (playerId: PlayerId) => void }).askResponses(2);

    expect(actions).toEqual(['hu', 'peng', 'pass']);
  });

  it('一炮多响会等待全部可胡玩家并只触发一次联合结算', () => {
    const engine = new GameEngine();
    engine.start(3);
    const context = engine.getContext();
    const discard = w(5);
    context.table.currentPhase = 'response';
    context.table.currentPlayer = 3;
    context.table.lastDiscard = discard;
    context.table.wall = [w(8), tiao2];
    const winningHand = [
      w(1), w(1), w(1), w(2), w(2), w(2),
      w(3), w(3), w(3), w(4), w(4), w(4), w(5),
    ];
    engine.getPlayer(0).hand = winningHand.map(card => ({ ...card }));
    engine.getPlayer(1).hand = winningHand.map(card => ({ ...card }));
    engine.getPlayer(2).hand = Array.from({ length: 13 }, () => tiao2);

    const requests: PlayerId[] = [];
    const events: string[] = [];
    let result: SettlementResult | undefined;
    engine.on('action:request', event => requests.push(event.player));
    engine.on('hu', event => events.push(`hu:${event.player}`));
    engine.on('game:over', event => {
      events.push('game:over');
      result = event.result;
    });

    (engine as unknown as { askResponses: (playerId: PlayerId) => void }).askResponses(3);
    expect(requests).toEqual([0, 1]);

    engine.play(0, { type: 'hu' });
    expect(events).toEqual([]);

    engine.play(1, { type: 'hu' });
    expect(events).toEqual(['hu:0', 'hu:1', 'game:over']);
    expect(result?.huPlayers).toEqual([0, 1]);
    expect(result?.scoreBreakdowns[0].pattern).toBeGreaterThan(0);
    expect(result?.scoreBreakdowns[1].pattern).toBeGreaterThan(0);
    expect(result?.scoreBreakdowns[3].pattern).toBeLessThan(0);
    expect(Object.values(result?.totals ?? {}).reduce((sum, score) => sum + score, 0)).toBe(0);
  });

  it('自摸结算把胡牌者标记为听牌并产生实际收付', () => {
    const engine = new GameEngine();
    engine.start(0);

    const context = engine.getContext();
    const winner = engine.getPlayer(0);
    winner.hand = [
      { suit: 'wan', rank: 1 }, { suit: 'wan', rank: 2 }, { suit: 'wan', rank: 3 },
      { suit: 'wan', rank: 4 }, { suit: 'wan', rank: 5 }, { suit: 'wan', rank: 6 },
      { suit: 'wan', rank: 7 }, { suit: 'wan', rank: 8 }, { suit: 'wan', rank: 9 },
      { suit: 'tiao', rank: 1 }, { suit: 'tiao', rank: 2 }, { suit: 'tiao', rank: 3 },
      { suit: 'tong', rank: 5 }, { suit: 'tong', rank: 5 },
    ];
    for (const id of [1, 2, 3] as PlayerId[]) {
      engine.getPlayer(id).hand = Array.from({ length: 13 }, () => tiao2);
    }
    context.table.lastDrawn = { suit: 'tong', rank: 5 };
    context.table.wall = [{ suit: 'wan', rank: 3 }];

    let result: SettlementResult | undefined;
    engine.on('game:over', event => {
      result = event.result;
    });

    (engine as unknown as {
      doSettlement: (huPlayerId: PlayerId, dianPaoPlayer: PlayerId | undefined, isSelfDraw: boolean) => void;
    }).doSettlement(0, undefined, true);

    expect(result?.tingStatus[0]).toBe(true);
    expect(result?.totals[0]).toBeGreaterThan(0);
    expect(result?.pairResults.filter(pair => pair.amount > 0)).toHaveLength(3);
  });

  it('补杠成功后把原碰牌组升级到杠区，不重复保留在碰区', () => {
    const engine = new GameEngine();
    engine.start(0);

    const player = engine.getPlayer(0);
    player.hand = [wan7, tiao2];
    player.pengArea = [wan7, wan7, wan7];
    engine.getContext().table.lastDrawn = wan7;
    for (const id of [1, 2, 3] as PlayerId[]) {
      engine.getPlayer(id).hand = Array.from({ length: 13 }, () => tiao2);
    }

    engine.play(0, { type: 'bu_gang', card: wan7 });

    expect(player.pengArea).toEqual([]);
    expect(player.gangArea).toEqual([
      { type: 'bu', cards: [wan7, wan7, wan7, wan7] },
    ]);
    expect(engine.getContext().table.tongXingZheng.has(0)).toBe(true);
    engine.play(0, { type: 'discard', card: tiao2 });
    expect(engine.getContext().table.discardRecords.at(-1)).toMatchObject({ playerId: 0, afterMeld: true });
  });

  it('暗杠只能由手牌中的四张同牌组成', () => {
    const engine = new GameEngine();
    engine.start(0);

    const player = engine.getPlayer(0);
    player.hand = [wan7, wan7, wan7, tiao2];

    engine.play(0, { type: 'an_gang', cards: [wan7, wan7, wan7, wan7] });

    expect(player.hand).toEqual([wan7, wan7, wan7, tiao2]);
    expect(player.gangArea).toEqual([]);
  });

  it('暗杠成功后立即获得通行证', () => {
    const engine = new GameEngine();
    engine.start(0);

    const player = engine.getPlayer(0);
    player.hand = [wan7, wan7, wan7, wan7, tiao2];

    engine.play(0, { type: 'an_gang', cards: [wan7, wan7, wan7, wan7] });

    expect(player.gangArea).toContainEqual({
      type: 'an',
      cards: [wan7, wan7, wan7, wan7],
    });
    expect(engine.getContext().table.tongXingZheng.has(0)).toBe(true);
    engine.play(0, { type: 'discard', card: tiao2 });
    expect(engine.getContext().table.discardRecords.at(-1)).toMatchObject({ playerId: 0, afterMeld: true });
  });

  it('明杠记录弃牌来源玩家并随事件发出', () => {
    const engine = new GameEngine();
    engine.start(2);
    const context = engine.getContext();
    const player = engine.getPlayer(0);
    player.hand = [wan7, wan7, wan7];
    context.table.currentPhase = 'response';
    context.table.currentPlayer = 2;
    context.table.lastDiscard = wan7;
    context.table.wall = [tiao2];

    let fromPlayer: PlayerId | undefined;
    engine.on('gang', event => {
      fromPlayer = event.fromPlayer;
    });

    const internals = engine as unknown as {
      responseActions: Map<PlayerId, { type: 'ming_gang'; discard: Card }>;
      resolveResponse: () => void;
    };
    internals.responseActions.set(0, { type: 'ming_gang', discard: wan7 });
    internals.resolveResponse();

    expect(player.gangArea[0]).toEqual({
      type: 'ming',
      cards: [wan7, wan7, wan7, wan7],
      fromPlayer: 2,
    });
    expect(engine.getActiveKong()).toMatchObject({ player: 0, gangType: 'ming', card: wan7, fromPlayer: 2 });
    expect(fromPlayer).toBe(2);
    expect(context.table.tongXingZheng.has(0)).toBe(true);
    engine.play(0, { type: 'discard', card: tiao2 });
    expect(engine.getContext().table.discardRecords.at(-1)).toMatchObject({ playerId: 0, afterMeld: true });
  });

  it('首张常鸡只在无人响应并关闭响应窗口后触发冲锋鸡事件', () => {
    const engine = new GameEngine();
    engine.start(1);
    const context = engine.getContext();
    context.table.currentPhase = 'response';
    context.table.currentPlayer = 1;
    context.table.lastDiscard = tiao1;
    context.table.discardRecords = [{ playerId: 1, card: tiao1 }];
    context.table.wall = [tiao2];

    const events: string[] = [];
    engine.on('chong_feng_ji', event => {
      events.push(`${event.type}:${event.player}`);
    });

    expect(events).toEqual([]);
    (engine as unknown as { resolveResponse: () => void }).resolveResponse();

    expect(events).toEqual(['chong_feng_ji:1']);
  });

  it('同一种常鸡全局只有第一张可以触发冲锋鸡事件', () => {
    const engine = new GameEngine();
    engine.start(2);
    const context = engine.getContext();
    context.table.currentPhase = 'response';
    context.table.currentPlayer = 2;
    context.table.lastDiscard = tiao1;
    context.table.discardRecords = [
      { playerId: 1, card: tiao1 },
      { playerId: 2, card: tiao1 },
    ];
    context.table.wall = [tiao2];

    let triggered = false;
    engine.on('chong_feng_ji', () => {
      triggered = true;
    });
    (engine as unknown as { resolveResponse: () => void }).resolveResponse();

    expect(triggered).toBe(false);
  });

  it('关闭冲锋责任鸡规则后不再触发对应事件', () => {
    const engine = new GameEngine({ chickenRules: { enabled: { chongFengJi: false } } });
    engine.start(1);
    const context = engine.getContext();
    context.table.currentPhase = 'response';
    context.table.currentPlayer = 1;
    context.table.lastDiscard = tiao1;
    context.table.discardRecords = [{ playerId: 1, card: tiao1 }];
    context.table.wall = [tiao2];

    const events: string[] = [];
    engine.on('chong_feng_ji', event => events.push(event.type));
    engine.on('responsibility_ji', event => events.push(event.type));
    (engine as unknown as { resolveResponse: () => void }).resolveResponse();

    expect(events).toEqual([]);
  });

  it('首张常鸡被碰后触发责任鸡事件而不触发冲锋鸡事件', () => {
    const engine = new GameEngine();
    engine.start(1);
    const context = engine.getContext();
    const player = engine.getPlayer(0);
    player.hand = [tiao1, tiao1, tiao2];
    context.table.currentPhase = 'response';
    context.table.currentPlayer = 1;
    context.table.lastDiscard = tiao1;
    context.table.discardRecords = [{ playerId: 1, card: tiao1 }];

    const effects: string[] = [];
    engine.on('responsibility_ji', event => {
      effects.push(`${event.type}:${event.fromPlayer}->${event.player}:${event.claimType}`);
    });
    engine.on('chong_feng_ji', event => effects.push(event.type));
    const internals = engine as unknown as {
      responseActions: Map<PlayerId, { type: 'peng'; discard: Card }>;
      resolveResponse: () => void;
    };
    internals.responseActions.set(0, { type: 'peng', discard: tiao1 });
    internals.resolveResponse();

    expect(effects).toEqual(['responsibility_ji:1->0:peng']);
    engine.play(0, { type: 'discard', card: tiao2 });
    expect(engine.getContext().table.discardRecords.at(-1)).toMatchObject({ playerId: 0, afterMeld: true });
  });

  it('首张常鸡被明杠后触发责任鸡事件', () => {
    const engine = new GameEngine();
    engine.start(2);
    const context = engine.getContext();
    const player = engine.getPlayer(0);
    player.hand = [tiao1, tiao1, tiao1];
    context.table.currentPhase = 'response';
    context.table.currentPlayer = 2;
    context.table.lastDiscard = tiao1;
    context.table.discardRecords = [{ playerId: 2, card: tiao1 }];
    context.table.wall = [tiao2];

    let claimType: string | undefined;
    engine.on('responsibility_ji', event => {
      claimType = event.claimType;
    });
    const internals = engine as unknown as {
      responseActions: Map<PlayerId, { type: 'ming_gang'; discard: Card }>;
      resolveResponse: () => void;
    };
    internals.responseActions.set(0, { type: 'ming_gang', discard: tiao1 });
    internals.resolveResponse();

    expect(claimType).toBe('ming_gang');
  });

  it('碰牌后出牌不会获得通行证', () => {
    const engine = new GameEngine();
    engine.start(1);
    const context = engine.getContext();
    const player = engine.getPlayer(0);
    player.hand = [wan7, wan7, tiao2];
    context.table.currentPhase = 'response';
    context.table.currentPlayer = 1;
    context.table.lastDiscard = wan7;

    const internals = engine as unknown as {
      responseActions: Map<PlayerId, { type: 'peng'; discard: Card }>;
      resolveResponse: () => void;
    };
    internals.responseActions.set(0, { type: 'peng', discard: wan7 });
    internals.resolveResponse();
    engine.play(0, { type: 'discard', card: tiao2 });

    expect(player.pengArea).toEqual([wan7, wan7, wan7]);
    expect(player.gangArea).toEqual([]);
    expect(context.table.tongXingZheng.has(0)).toBe(false);
  });

  it('响应阶段拒绝客户端绕过规则提交无通行证的小牌点炮胡', () => {
    const engine = new GameEngine();
    engine.start(1);
    const context = engine.getContext();
    const player = engine.getPlayer(0);
    player.hand = [
      { suit: 'wan', rank: 1 }, { suit: 'wan', rank: 2 }, { suit: 'wan', rank: 3 },
      { suit: 'wan', rank: 4 }, { suit: 'wan', rank: 5 }, { suit: 'wan', rank: 6 },
      { suit: 'wan', rank: 7 }, { suit: 'wan', rank: 8 }, { suit: 'wan', rank: 9 },
      tiao1, tiao1,
      { suit: 'tiao', rank: 4 }, { suit: 'tiao', rank: 4 },
    ];
    context.table.currentPhase = 'response';
    context.table.currentPlayer = 1;
    context.table.lastDiscard = tiao1;

    engine.play(0, { type: 'hu' });

    const responseActions = (engine as unknown as {
      responseActions: Map<PlayerId, { type: string }>;
    }).responseActions;
    expect(responseActions.has(0)).toBe(false);
  });

  it('无通行证的小牌可以抢杠胡，并以被抢的补杠牌结算', () => {
    const engine = new GameEngine();
    engine.start(0);
    const context = engine.getContext();
    const winner = engine.getPlayer(1);
    winner.hand = [
      { suit: 'wan', rank: 1 }, { suit: 'wan', rank: 2 }, { suit: 'wan', rank: 3 },
      { suit: 'wan', rank: 4 }, { suit: 'wan', rank: 5 }, { suit: 'wan', rank: 6 },
      { suit: 'wan', rank: 7 }, { suit: 'wan', rank: 8 }, { suit: 'wan', rank: 9 },
      tiao1, tiao1,
      { suit: 'tiao', rank: 4 }, { suit: 'tiao', rank: 4 },
    ];
    winner.pengArea = [];
    winner.gangArea = [];
    for (const id of [2, 3] as PlayerId[]) {
      engine.getPlayer(id).hand = Array.from({ length: 13 }, () => tiao2);
    }
    context.table.currentPlayer = 0;
    context.table.lastDiscard = undefined;
    context.table.wall = [{ suit: 'wan', rank: 3 }];

    let huCard: Card | undefined;
    let result: SettlementResult | undefined;
    engine.on('hu', event => {
      huCard = event.card;
    });
    engine.on('game:over', event => {
      result = event.result;
    });

    const robbed = (engine as unknown as {
      checkQiangGang: (playerId: PlayerId, card: Card) => boolean;
    }).checkQiangGang(0, tiao1);

    expect(robbed).toBe(true);
    expect(huCard).toBeUndefined();
    expect(engine.play(1, {type:'hu'}).accepted).toBe(true);
    expect(huCard).toEqual(tiao1);
    expect(result?.specialHu).toContain('qiang_gang');
  });

  it('杠后下一次出牌标记为杠上炮', () => {
    const engine = new GameEngine();
    engine.start(0);
    const context = engine.getContext();
    const player = engine.getPlayer(0);
    player.hand = [wan7, tiao2];
    context.table.currentPhase = 'discard';
    context.table.currentPlayer = 0;
    context.table.lastDrawn = tiao2;
    (engine as unknown as { gangReplacementPlayer?: PlayerId }).gangReplacementPlayer = 0;
    let markedOnDiscard: boolean | undefined;
    engine.on('discard', () => {
      markedOnDiscard = context.table.lastDiscardIsGangShangPao;
    });

    engine.play(0, { type: 'discard', card: wan7 });

    expect(markedOnDiscard).toBe(true);
  });

  it('杠上炮会同时烧掉点炮者的鸡分和杠分', () => {
    const engine = new GameEngine();
    engine.start(0);
    const context = engine.getContext();
    const discarder = engine.getPlayer(0);
    const winner = engine.getPlayer(1);

    discarder.gangArea = [{
      type: 'an',
      cards: [wan7, wan7, wan7, wan7],
    }];
    discarder.discardHistory = [tiao1];
    winner.hand = [
      { suit: 'wan', rank: 1 }, { suit: 'wan', rank: 2 }, { suit: 'wan', rank: 3 },
      { suit: 'wan', rank: 4 }, { suit: 'wan', rank: 5 }, { suit: 'wan', rank: 6 },
      { suit: 'wan', rank: 7 }, { suit: 'wan', rank: 8 }, { suit: 'wan', rank: 9 },
      tiao1, tiao1,
      { suit: 'tiao', rank: 4 }, { suit: 'tiao', rank: 4 },
    ];
    for (const id of [2, 3] as PlayerId[]) {
      engine.getPlayer(id).hand = Array.from({ length: 13 }, () => tiao2);
    }
    context.table.lastDiscard = tiao1;
    context.table.lastDiscardIsGangShangPao = true;
    context.table.discardRecords = [{ playerId: 0, card: tiao1 }];
    context.table.wall = [{ suit: 'wan', rank: 3 }];

    let result: SettlementResult | undefined;
    engine.on('game:over', event => {
      result = event.result;
    });

    (engine as unknown as {
      doSettlement: (huPlayerId: PlayerId, dianPaoPlayer: PlayerId | undefined, isSelfDraw: boolean) => void;
    }).doSettlement(1, 0, false);

    expect(result?.specialHu).toContain('gang_shang_pao');
    expect(result?.jiScores[0]).toBe(0);
    expect(result?.gangScores[0]).toBe(0);
  });
});
