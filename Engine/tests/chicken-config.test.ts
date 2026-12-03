import { describe, expect, it } from 'vitest';
import { createChickenRules, DEFAULT_CHICKEN_RULES } from '../config/chicken';
import { GameEngine } from '../engine';
import { createPlayer } from '../core/table';
import {
  calcJiScoreFull,
  calcResponsibilityJiAdjustments,
  getFanPaiJiCards,
} from '../core/rules';
import type { Card } from '../types/card';
import type { GameContext, PlayerId, TableState } from '../types/game';

const w = (rank: number): Card => ({ suit: 'wan', rank });
const t = (rank: number): Card => ({ suit: 'tiao', rank });
const T = (rank: number): Card => ({ suit: 'tong', rank });

function context(): GameContext {
  const table: TableState = {
    wall: [],
    discardZone: [],
    discardRecords: [],
    currentPhase: 'settlement',
    currentPlayer: 0,
    dealer: 0,
    turnCount: 1,
    tongXingZheng: new Set(),
  };
  return {
    players: [createPlayer(0), createPlayer(1), createPlayer(2), createPlayer(3)],
    table,
  };
}

describe('鸡牌规则配置', () => {
  it('默认保留 +1 翻牌鸡，本鸡与上下鸡作为独立追加项', () => {
    expect(DEFAULT_CHICKEN_RULES).toEqual({
      enabled: { changJi: true, fanPaiJi: true, jinJi: true, chongFengJi: true, followChong: false },
      changJiCards: [t(1), T(8)],
      fanPai: { benJi: false, shangXiaJi: false },
    });
    expect(getFanPaiJiCards(T(7))).toEqual([T(8)]);

    const benJi = createChickenRules({ fanPai: { benJi: true } });
    expect(getFanPaiJiCards(T(7), benJi)).toEqual([T(8), T(7)]);

    const shangXiaJi = createChickenRules({ fanPai: { shangXiaJi: true } });
    expect(getFanPaiJiCards(T(7), shangXiaJi)).toEqual([T(8), T(6)]);

    const both = createChickenRules({ fanPai: { benJi: true, shangXiaJi: true } });
    expect(getFanPaiJiCards(T(7), both)).toEqual([T(8), T(7), T(6)]);
  });

  it('关闭翻牌鸡后不再生成翻牌鸡牌', () => {
    const rules = createChickenRules({ enabled: { fanPaiJi: false }, fanPai: { benJi: true, shangXiaJi: true } });
    expect(getFanPaiJiCards(T(7), rules)).toEqual([]);
  });

  it('四个捉鸡开关分别控制常鸡、翻牌鸡、金鸡和冲锋责任鸡', () => {
    const game = context();
    game.players[0].hand = [T(8)];
    game.players[0].discardHistory = [t(1)];
    game.table.discardRecords = [{ playerId: 0, card: t(1) }];

    const commonOff = createChickenRules({ enabled: { changJi: false } });
    expect(calcJiScoreFull(0, game, [T(8)], null, [], true, undefined, undefined, commonOff).score).toBe(1);

    const fanOff = createChickenRules({ enabled: { fanPaiJi: false } });
    expect(calcJiScoreFull(0, game, [T(8)], null, [], true, undefined, undefined, fanOff).score).toBe(6);

    const goldOff = createChickenRules({ enabled: { jinJi: false } });
    expect(calcJiScoreFull(0, game, [T(8)], null, [], true, undefined, undefined, goldOff).score).toBe(6);

    const chongOff = createChickenRules({ enabled: { chongFengJi: false } });
    expect(calcJiScoreFull(0, game, [T(8)], null, [], true, undefined, undefined, chongOff).score).toBe(8);
    const claimed = [{ playerId: 0 as PlayerId, card: t(1), claimedBy: 1 as PlayerId, claimType: 'peng' as const }];
    expect(calcResponsibilityJiAdjustments(claimed, undefined, undefined, chongOff)).toEqual({});
  });

  it('上下鸡在一与九之间循环', () => {
    const rules = createChickenRules({ fanPai: { shangXiaJi: true } });
    expect(getFanPaiJiCards(w(1), rules)).toEqual([w(2), w(9)]);
    expect(getFanPaiJiCards(w(9), rules)).toEqual([w(1), w(8)]);
  });

  it('任意牌可配置为常鸡，并进入常鸡与冲锋鸡计算', () => {
    const rules = createChickenRules({ changJiCards: [w(5)] });
    const game = context();
    game.players[0].hand = [w(5), t(1)];

    expect(calcJiScoreFull(0, game, T(2), null, [], true, undefined, undefined, rules).score)
      .toBe(2);

    game.players[0].hand = [];
    game.players[0].discardHistory = [w(5)];
    game.table.discardRecords = [{ playerId: 0, card: w(5) }];
    expect(calcJiScoreFull(0, game, T(2), null, [], true, undefined, undefined, rules).score)
      .toBe(4);
  });

  it.each([
    ['默认 +1', T(7), createChickenRules({ changJiCards: [T(8)] }), T(8)],
    ['本鸡', T(7), createChickenRules({ changJiCards: [T(7)], fanPai: { benJi: true } }), T(7)],
    ['上下鸡', T(7), createChickenRules({ changJiCards: [T(6)], fanPai: { shangXiaJi: true } }), T(6)],
  ])('%s 与常鸡重合时只计一次并升级为金鸡', (_name, flipped, rules, goldCard) => {
    const game = context();
    game.players[0].hand = [goldCard];
    const fanPaiJiCards = getFanPaiJiCards(flipped, rules);

    expect(calcJiScoreFull(
      0,
      game,
      fanPaiJiCards,
      null,
      [],
      true,
      undefined,
      undefined,
      rules,
    ).score).toBe(6);
  });

  it('自定义常鸡与翻牌鸡重合时，责任鸡差额也使用金鸡倍率', () => {
    const rules = createChickenRules({ changJiCards: [w(5)] });
    const records = [{
      playerId: 0 as PlayerId,
      card: w(5),
      claimedBy: 1 as PlayerId,
      claimType: 'peng' as const,
    }];

    expect(calcResponsibilityJiAdjustments(records, [w(5)], undefined, rules)).toEqual({
      1: { 0: 6 },
    });
  });

  it('GameEngine 将鸡牌配置用于真实翻牌与结算', () => {
    const engine = new GameEngine({
      chickenRules: {
        changJiCards: [T(8)],
        fanPai: { benJi: false, shangXiaJi: false },
      },
    });
    engine.start(0);
    engine.getPlayer(0).hand = [
      w(1), w(2), w(3),
      w(4), w(5), w(6),
      w(7), w(8), w(9),
      t(2), t(3), t(4),
      T(8), T(8),
    ];
    const game = engine.getContext();
    game.table.lastDrawn = T(8);
    game.table.wall = [T(7)];

    let settlement: import('../types/game').SettlementResult | undefined;
    engine.on('game:over', event => { settlement = event.result; });
    (engine as unknown as {
      doSettlement: (huPlayerId: PlayerId, dianPaoPlayer: PlayerId | undefined, isSelfDraw: boolean) => void;
    }).doSettlement(0, undefined, true);

    expect(settlement?.fanPaiJiCards).toEqual([T(8)]);
    expect(settlement?.changJiCards).toEqual([T(8)]);
    expect(settlement?.jiScores[0]).toBe(12);
  });
});
