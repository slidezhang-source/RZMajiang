import { describe, expect, it } from 'vitest';
import { GameEngine } from '../engine';
import { DEFAULT_GAME_RULES, seaBottomActive, validateGameRules } from '../config/game';
import { getAvailableActions, getBaoTingDiscards } from '../core/rules';
import { winChoice } from '../agent/winValue';
import { chooseFallbackCandidate } from '../agent/fallback';
import { createAgentDecisionRequest } from '../agent/protocol';
import { decideGuizhou } from '../../Agent/algorithm/guizhou';
import type { Card } from '../types/card';
import type { SettlementResult } from '../types/game';
import type { DecisionSnapshot } from '../types/snapshot';

const w = (rank: number): Card => ({ suit: 'wan', rank });
const t = (rank: number): Card => ({ suit: 'tiao', rank });
const c = (rank: number): Card => ({ suit: 'tong', rank });
const ready = [w(1),w(2),w(3),w(4),w(5),w(6),w(7),w(8),w(9),t(2),t(3),t(4),c(5)];

function table(wall: number, mustWin: boolean | undefined, simple = false, enabled = true) {
  const engine = new GameEngine({
    gameRules: !enabled
      ? { ...validateGameRules(), seaBottom: undefined }
      : mustWin === undefined ? undefined : { ...validateGameRules(), seaBottom: { multiplier: 3, mustWin } },
    scoringRules: {scoringMode: simple ? 'simple' : 'detailed'},
  });
  engine.start({ humanSeat: 1, dealer: 0, seed: 15 });
  const ctx = engine.getContext();
  ctx.players.forEach(p => { p.hand = []; });
  ctx.table.wall = Array.from({length: wall}, () => c(5));
  ctx.table.currentPlayer = 0;
  ctx.table.currentPhase = 'discard';
  let snapshot: DecisionSnapshot | undefined;
  let result: SettlementResult | undefined;
  engine.on('decision:snapshot', event => { snapshot = event.snapshot; });
  engine.on('settlement', event => { result = event.result; });
  return {engine, ctx, snapshot: () => snapshot!, result: () => result!};
}

describe('杠牌必须能从牌尾补摸', () => {
  it.each(['an_gang', 'bu_gang'] as const)('空墙拒绝 %s，剩一张时可以杠并补摸', type => {
    const { engine, ctx } = table(0, false);
    const player = ctx.players[0];
    player.hand = [w(1), w(1), w(1), w(1), t(2), t(3), t(4), c(2), c(3), c(4), w(9)];
    player.pengArea = [w(9), w(9), w(9)];
    ctx.table.lastDrawn = w(9);
    const actions = () => getAvailableActions(player, ctx.table, ctx).map(action => action.type);
    const kong = type === 'an_gang'
      ? { type, cards: [w(1), w(1), w(1), w(1)] as [Card, Card, Card, Card] }
      : { type, card: w(9) };

    expect(actions()).toContain('discard');
    expect(actions()).not.toContain(type);
    expect(engine.play(0, kong)).toMatchObject({ accepted: false, reason: 'illegal_action' });
    expect(player.gangArea).toHaveLength(0);
    expect(player.pengArea).toHaveLength(3);

    ctx.table.wall = [c(5)];
    expect(actions()).toContain(type);
    expect(engine.play(0, kong).accepted).toBe(true);
    expect(ctx.table.lastDrawn).toEqual(c(5));
    expect(ctx.table.wall).toHaveLength(0);
    expect(actions()).not.toContain('an_gang');
  });

  it.each([0, 1])('牌墙剩 %i 张时，明杠响应取决于能否补摸，仍可碰或过', remaining => {
    const game = table(remaining, false);
    const { players } = game.ctx;
    players[0].hand = [w(7)];
    players[1].hand = [w(7), w(7), w(7), ...ready.slice(0, 6), t(1), t(2), t(6), t(9)];
    expect(game.engine.play(0, { type: 'discard', card: w(7) }).accepted).toBe(true);
    const actions = game.snapshot().availableActions.map(action => action.type);
    expect(actions).toEqual(expect.arrayContaining(['peng', 'pass']));
    expect(actions.includes('ming_gang')).toBe(remaining > 0);

    const result = game.engine.play(1, { type: 'ming_gang', discard: w(7) });
    if (remaining === 0) {
      expect(result).toMatchObject({ accepted: false, reason: 'illegal_action' });
      expect(game.engine.play(1, { type: 'peng', discard: w(7) }).accepted).toBe(true);
    } else {
      expect(result.accepted).toBe(true);
      expect(game.ctx.table.lastDrawn).toEqual(c(5));
      expect(game.ctx.table.wall).toHaveLength(0);
    }
  });
});

describe('默认海底捞月', () => {
  it.each([['two', 2], ['three', 3], ['standard', 4]] as const)('%s 末圈按座位数判定，末张只在墙空后生效', (mode, count) => {
    const rules = validateGameRules({ ...DEFAULT_GAME_RULES, mode, seaBottom: { multiplier: 2, mustWin: false, range: 'round' } });
    expect(seaBottomActive(rules, count)).toBe(false);
    expect(seaBottomActive(rules, count - 1)).toBe(true);
    rules.seaBottom!.range = 'last';
    expect(seaBottomActive(rules, 1)).toBe(false);
    expect(seaBottomActive(rules, 0)).toBe(true);
  });

  it('关闭报听后首轮不再提供报听，末张点炮使用固定分且不改变杠分', () => {
    const engine = new GameEngine({
      gameRules: { ...DEFAULT_GAME_RULES, baoTing: false, seaBottom: { range: 'last', mustWin: true, multiplier: 2 } },
      scoringRules: { fixedScores: { seaBottom: 7 }, gangScores: { an: 19 } },
    });
    engine.start({ seed: 15, humanSeat: 1, dealer: 0 });
    const { players, table } = engine.getContext();
    players[0].hand = [...ready, c(7)];
    expect(getBaoTingDiscards({ ...players[0], gameRules: DEFAULT_GAME_RULES })).not.toHaveLength(0);
    expect(getBaoTingDiscards(players[0])).toHaveLength(0);
    players.forEach(player => { player.hand = []; });
    table.wall = [];
    table.currentPhase = 'discard';
    table.currentPlayer = 0;
    players[0].hand = [c(5)];
    players[1].hand = [w(4), w(5), w(6), w(7), w(8), w(9), t(1), t(2), t(3), c(5)];
    players[1].gangArea = [{ type: 'an', cards: [w(1), w(1), w(1), w(1)] }];
    let result!: SettlementResult;
    engine.on('settlement', event => { result = event.result; });
    expect(engine.play(0, { type: 'discard', card: c(5) }).accepted).toBe(true);
    expect(engine.play(1, { type: 'hu' }).accepted).toBe(true);
    expect(result.finalPatternScore).toBe(result.patternScore + 7);
    expect(result.gangScores[1]).toBe(19);
  });

  it('开局使用不可改写的默认倍率 2，海底必胡关闭', () => {
    const engine = new GameEngine();
    engine.start({ seed: 15, humanSeat: 1 });
    expect(engine.getContext().table.gameRules?.seaBottom).toEqual({ multiplier: 2, mustWin: false });
    expect(Object.isFrozen(DEFAULT_GAME_RULES.seaBottom)).toBe(true);
  });

  it.each([[0, true], [1, true], [2, true], [3, true], [4, false], [5, false]] as const)(
    '牌墙剩 %i 张时海底状态为 %s',
    (remaining, active) => expect(seaBottomActive(DEFAULT_GAME_RULES, remaining)).toBe(active),
  );

  it.each(['zimo', 'dianpao'] as const)('%s 只将牌型分乘 2，鸡分和杠分保持原值', paymentType => {
    function settle(enabled: boolean) {
      const game = table(paymentType === 'zimo' ? 4 : 3, undefined, false, enabled);
      const { players } = game.ctx;
      players[0].hand = [paymentType === 'dianpao' ? c(5) : w(9)];
      players[1].hand = [w(4), w(5), w(6), w(7), w(8), w(9), t(1), t(2), t(3), c(5)];
      players[1].gangArea = [{ type: 'an', cards: [w(1), w(1), w(1), w(1)] }];
      expect(game.engine.play(0, { type: 'discard', card: players[0].hand[0] })).toMatchObject({ accepted: true });
      expect(game.engine.play(1, { type: 'hu' })).toMatchObject({ accepted: true });
      return game.result();
    }

    const base = settle(false);
    const sea = settle(true);
    expect(base).toMatchObject({ paymentType });
    expect(base.seaBottomMultiplier).toBeUndefined();
    expect(sea).toMatchObject({ paymentType, seaBottomMultiplier: 2, finalPatternScore: 2 * base.finalPatternScore });
    expect(base.finalPatternScore).toBeGreaterThan(0);
    expect(base.jiScores[1]).toBeGreaterThan(0);
    expect(base.gangScores[1]).toBeGreaterThan(0);
    expect(sea.jiScores).toEqual(base.jiScores);
    expect(sea.gangScores).toEqual(base.gangScores);
  });

  it('牌墙耗尽流局时，非零查叫分照常结算', () => {
    function settle(enabled: boolean) {
      const game = table(0, undefined, false, enabled);
      game.ctx.players[0].hand = [w(9)];
      game.ctx.players[1].hand = [...ready];
      expect(game.engine.play(0, { type: 'discard', card: w(9) }).accepted).toBe(true);
      return game.result();
    }

    const base = settle(false);
    const sea = settle(true);
    expect(sea.paymentType).toBe('liuju');
    expect(sea.seaBottomMultiplier).toBeUndefined();
    expect(sea.tingStatus[1]).toBe(true);
    expect(sea.totals[1]).toBeGreaterThan(0);
    expect(sea).toEqual(base);
  });

  it.each([false, true])('点炮响应的过牌选项随必胡开关切换，必胡=%s', mustWin => {
    const game = table(3, mustWin ? true : undefined);
    game.ctx.players[0].hand = [c(5)];
    game.ctx.players[1].hand = [...ready];
    game.ctx.players[1].isBaoTing = true;
    expect(game.engine.play(0, { type: 'discard', card: c(5) }).accepted).toBe(true);
    const actions = game.snapshot().availableActions.map(action => action.type);
    if (mustWin) expect(actions).toEqual(['hu']);
    else expect(actions).toEqual(expect.arrayContaining(['hu', 'pass']));
    expect(game.engine.play(1, { type: 'pass' }).accepted).toBe(!mustWin);
  });
});

describe('海底与过胡', () => {
  it.each([false, true])('从真实摸走倒数第四张起乘最终分，翻鸡不提前触发，简要=%s', simple => {
    function run(beforeDraw: number, enabled: boolean) {
      const game = table(beforeDraw, true, simple, enabled);
      game.ctx.players[0].hand = [w(9)];
      game.ctx.players[1].hand = [...ready];
      expect(game.engine.play(0, {type:'discard', card:w(9)}).accepted).toBe(true);
      expect(game.ctx.table.wall).toHaveLength(beforeDraw - 1);
      const actions = game.snapshot().availableActions;
      if (beforeDraw === 4 && enabled) {
        expect(actions.map(a => a.type)).toEqual(['hu']);
        expect(game.engine.play(1, {type:'discard', card:c(5)}).accepted).toBe(false);
      } else expect(actions.some(a => a.type === 'discard')).toBe(true);
      expect(game.engine.play(1, {type:'hu'}).accepted).toBe(true);
      return game.result();
    }
    const base = run(4, false);
    const sea = run(4, true);
    expect(sea.finalPatternScore).toBe(3 * base.finalPatternScore);
    expect(sea.jiScores).toEqual(base.jiScores);
    expect(sea.gangScores).toEqual(base.gangScores);
    expect(run(5, true).seaBottomMultiplier).toBeUndefined();
  });

  it('点炮保持资格限制，一炮多响逐人加倍且拒绝过', () => {
    const game = table(3, true);
    const {players, table: state} = game.ctx;
    players[0].hand = [c(5)];
    players[1].hand = [...ready];
    players[2].hand = [...ready];
    state.lastDrawn = c(5);
    state.currentPhase = 'response'; state.lastDiscard = c(5);
    expect(getAvailableActions(players[1],state,game.ctx).some(a => a.type === 'hu')).toBe(false);
    players[1].isBaoTing = players[2].isBaoTing = true;
    state.currentPhase = 'discard';
    game.engine.play(0, {type:'discard', card:c(5)});
    expect(game.engine.play(1, {type:'pass'}).accepted).toBe(false);
    for (const id of [1,2] as const) expect(game.engine.play(id, {type:'hu'}).accepted).toBe(true);
    const result = game.result();
    expect(result.huPlayers).toEqual([1,2]);
    for (const id of [1,2] as const) {
      const detail = result.huDetails![id]!;
      expect(detail.finalPatternScore).toBe(3 * detail.patternScore);
    }
  });

  it.each([4,3])('抢补杠从动作入口等待响应，牌墙剩 %i', wall => {
    const game = table(wall, false);
    const {players, table: state} = game.ctx;
    state.lastDrawn = c(5);
    players[0].hand = [c(5)];
    players[0].pengArea = [c(5),c(5),c(5)];
    players[1].hand = [...ready];
    state.discardRecords.push({playerId:0, card:t(1)});
    expect(game.engine.play(0,{type:'bu_gang',card:c(5)}).accepted).toBe(true);
    expect(game.snapshot().decisionContext).toMatchObject({robbingKong:true});
    expect(game.result()).toBeUndefined();
    expect(players[0].gangArea).toHaveLength(0);
    if (wall === 4) {
      expect(game.engine.play(1,{type:'pass'}).accepted).toBe(true);
      expect(players[0].gangArea[0].type).toBe('bu');
      expect(state.wall).toHaveLength(3);
    } else {
      expect(game.snapshot().availableActions.map(a => a.type)).toEqual(['hu']);
      expect(game.engine.play(1,{type:'pass'}).accepted).toBe(false);
      game.engine.play(1,{type:'hu'});
      expect(game.result().specialHu).toContain('qiang_gang');
      expect(game.result().seaBottomMultiplier).toBe(3);
      expect(players[0].pengArea).toHaveLength(3);
    }
    expect(state.discardRecords[0].claimedBy).toBeUndefined();
  });

  it('牌墙将空，公开杠分使小胡亏分；三种决策通道共用估值', () => {
    const game = table(2, false, false, false);
    const {players} = game.ctx;
    players[0].hand = [w(9)];
    players[1].hand = [...ready]; players[1].isBaoTing = false;
    for (const p of [players[0],players[2],players[3]]) p.isBaoTing = true;
    game.ctx.table.lastDrawn = w(9);
    // Skip opening bonuses so this is a small late-game win.
    (game.engine as unknown as {drawCounts: number[]}).drawCounts[1] = 3;
    players[2].gangArea = Array.from({length: 4}, (_, i) => ({type:'an',cards:[w(i+1),w(i+1),w(i+1),w(i+1)]}));
    game.engine.play(0,{type:'discard',card:w(9)});
    const snap = game.snapshot();
    expect(snap.winEstimate!.winNet).toBeLessThan(0);
    expect(snap.winEstimate!.drawNet).toBe(0);
    for (const [profile, expected] of [['conservative','discard'],['high_variance','hu']] as const) {
      expect(winChoice(snap,profile)?.type).toBe(expected);
      expect(chooseFallbackCandidate(snap,profile).action.type).toBe(expected);
      const request = createAgentDecisionRequest({ requestId:'d1', sessionId:'test', snapshot:snap, strategy:{profile} });
      const decision = decideGuizhou(request);
      expect(request.candidates.find(c => c.actionId === decision.actionId)?.action.type).toBe(expected);
    }
  });
});
