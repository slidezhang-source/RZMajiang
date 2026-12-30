import { describe, expect, it } from 'vitest';
import { createPlayerGameView } from '../../Server/playerView';
import { DEFAULT_GAME_RULES, validateGameRules } from '../config/game';
import { createScoringRules } from '../config/scoring';
import { canDeclareShiSanLan, canPlayerHu, canPlayerSelfDraw, getAvailableActions,
  getPlayerTingCards, getPlayerPatterns } from '../core/rules';
import { calcPatternScore, getSettlementTingStatus } from '../core/settlement';
import { GameEngine } from '../engine';
import { createDecisionSnapshot } from '../snapshot';
import type { Card, Suit } from '../types/card';
import type { SettlementResult } from '../types/game';

function cards(suit: Suit, ranks: number[]): Card[] {
  return ranks.map(rank => ({ suit, rank }));
}
const odd = [1, 3, 5, 7, 9];
const hand = [...cards('wan', odd), ...cards('tiao', odd), ...cards('tong', [2, 4, 6, 8])];
const other = { suit: 'wan', rank: 2 } as const;
const rules = { ...DEFAULT_GAME_RULES, mode: 'two' as const, baoTing: false, missingSuit: true };
const action = { type: 'bao_ting', shiSanLan: true, card: hand[0] } as const;

function makeGame(seed = 29) {
  const engine = new GameEngine({ gameRules: rules, scoringRules: {
    fixedScores: { shi_san_lan: 37 }, suGuaDouEnabled: false,
  } });
  engine.start({ seed, dealer: 0 });
  const ctx = engine.getContext();
  const player = engine.getPlayer(0);
  player.hand = [...hand];
  ctx.table.lastDrawn = hand[13];
  ctx.players[1].hand = [...hand.slice(1)];
  ctx.table.wall.push(other);
  const options = () => getAvailableActions(player, ctx.table, ctx);
  return { engine, player, ctx, options };
}

describe('十三烂报听', () => {
  it('首摸十四张整手判定，普通报听关闭仍可任意选牌，不能伪造声明', () => {
    const { engine, player, ctx, options } = makeGame();
    const offers = options().filter(a => a.type === 'bao_ting');
    expect(offers.map(a => a.card)).toEqual(hand);
    expect(createDecisionSnapshot(ctx, 0, offers, 1).availableActions).toContainEqual(action);
    expect(engine.play(0, { type: 'bao_ting', card: hand[0] }).accepted).toBe(false);
    for (const last of [hand[0], other]) {
      player.hand = [...hand.slice(0, 13), last];
      expect(engine.play(0, action).accepted).toBe(false);
    }
    player.hand = [...hand];
    expect(canDeclareShiSanLan({ ...player, hand: hand.slice(1) })).toBe(false);
    expect(canDeclareShiSanLan({ ...player, discardHistory: [other] })).toBe(false);
    expect(canDeclareShiSanLan({ ...player, pengArea: [other, other, other] })).toBe(false);
    expect(canDeclareShiSanLan({ ...player, gangArea: [{ type: 'an', cards: Array(4).fill(other) }] })).toBe(false);
    player.gameRules = validateGameRules({ ...rules, shiSanLan: false });
    expect(engine.play(0, action).accepted).toBe(false);
    expect(() => validateGameRules({ ...rules, shiSanLan: 1 })).toThrow('十三烂');
  });

  it('放弃后不能补报，闲家首摸可以声明', () => {
    const { engine, ctx, player } = makeGame();
    ctx.table.wall.push(hand[0]);
    engine.play(0, { type: 'discard', card: hand[0] });
    expect(canDeclareShiSanLan(player)).toBe(false);
    expect(engine.play(1, action).accepted).toBe(true);
    expect(ctx.players[1].shiSanLanWait).toBeDefined();
  });

  it('只从余牌选取一个听张，可重放，响应、查叫与重连一致，公开事件及对手视图不泄露听张', () => {
    const { engine, ctx, player } = makeGame();
    let declaration;
    engine.on('bao_ting', event => { declaration = event; });
    expect(engine.play(0, action).accepted).toBe(true);
    expect(declaration).toEqual({ ...action, player: 0 });
    const wait = player.shiSanLanWait!;
    expect(hand.slice(1)).toContainEqual(wait);
    expect(getPlayerTingCards(player)).toEqual([wait]);
    expect(getSettlementTingStatus(ctx.players, null)[0]).toBe(true);
    expect(canPlayerHu(player, other)).toBe(false);
    expect(canPlayerHu(player, wait)).toBe(true);
    const draw = (card: Card) => canPlayerSelfDraw({ ...player, hand: [...player.hand, card] }, card);
    expect(draw(other)).toBe(false);
    expect(draw(wait)).toBe(true);
    const view = (playerId: 0 | 1) => createPlayerGameView({ context: ctx, playerId, gameRevision: 1 });
    expect(view(0).self.shiSanLanWait).toEqual(wait);
    expect(view(1).opponents[0].shiSanLan).toBe(true);
    expect(JSON.stringify(view(1))).not.toContain('shiSanLanWait');
    const opponent = createDecisionSnapshot(ctx, 1, [], 2).opponents[0];
    expect(opponent.shiSanLan).toBe(true);
    expect(opponent).not.toHaveProperty('shiSanLanWait');
    const targets = [29, 1, 2, 3, 4].map(seed => {
      const game = makeGame(seed);
      game.engine.play(0, action);
      return game.player.shiSanLanWait;
    });
    expect(targets[0]).toEqual(wait);
    expect(new Set(targets.map(t => JSON.stringify(t))).size).toBeGreaterThan(1);
  });

  it.each([true, false])('实局只胡指定牌，独立计分且不重复计报听胡，自摸=%s', selfDraw => {
    const { engine, player, ctx, options } = makeGame();
    let result: SettlementResult | undefined;
    engine.on('settlement', event => { result = event.result; });
    engine.play(0, action);
    const wait = player.shiSanLanWait!;
    expect(getPlayerPatterns(player, wait)).toEqual(['shi_san_lan']);
    if (selfDraw) ctx.table.wall.push(wait);
    expect(engine.play(1, { type: 'discard', card: selfDraw ? other : wait }).accepted).toBe(true);
    expect(options()).toContainEqual({ type: 'hu' });
    expect(engine.play(0, { type: 'hu' }).accepted).toBe(true);
    expect(result?.patterns).toEqual(['shi_san_lan']);
    expect(result?.finalPatternScore).toBe(37);
    expect(result?.flowerPigPlayers).not.toContain(0);
    engine.start(0);
    expect(engine.getPlayer(0).shiSanLanWait).toBeUndefined();
  });

  it('未摸中只能摸切，旧方案继承报听分，支持零分和简要计分', () => {
    const { engine, ctx, options } = makeGame();
    engine.play(0, action);
    ctx.table.wall.push(other);
    engine.play(1, { type: 'discard', card: other });
    expect(options()).toEqual([{ type: 'discard', card: other }]);
    const score = (s: Parameters<typeof createScoringRules>[0]) =>
      calcPatternScore(['shi_san_lan'], [], false, createScoringRules(s));
    expect(score({ patternScores: { bao_ting_hu: 33 } })).toBe(33);
    expect(score({ fixedScores: { shi_san_lan: 0 } })).toBe(0);
    expect(score({ scoringMode: 'simple' })).toBe(25);
  });
});
