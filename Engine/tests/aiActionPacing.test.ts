import { describe, expect, it } from 'vitest';
import { nextAIActionTime, planAIPacing } from '../config/aiActionPacing';
import { GameEngine } from '../engine';
import type { SettlementResult } from '../types/game';
import { fiveWan, preparePassResponses } from './passResponseFixture';

describe.each([0, 500, 5000, -1, 6000, NaN])('动作间隔 %s', interval => {
  it.each([0, 1700])('previous=%i 时只有过跳过排队', previous => {
    expect(planAIPacing(1000, previous, interval, { type: 'pass' }))
      .toEqual({ executeAt: 1000, nextPrevious: previous });
    const executeAt = nextAIActionTime(1000, previous, interval);
    for (const type of ['peng', 'discard', 'hu', 'ming_gang', 'an_gang', 'bu_gang'] as const) {
      expect(planAIPacing(1000, previous, interval, { type })).toEqual({ executeAt, nextPrevious: executeAt });
    }
  });
});


it('同一弃牌先过后碰或先碰后过，牌局与最终结算一致', () => {
  function finish(order: Array<1 | 2 | 3>) {
    const engine = new GameEngine();
    engine.start({ humanSeat: 1, seed: 7 });
    preparePassResponses(engine);
    let settlement: SettlementResult | undefined;
    engine.on('settlement', e => { settlement = e.result; });
    expect(engine.play(0, { type: 'discard', card: fiveWan }).accepted).toBe(true);
    for (const id of order) {
      expect(engine.play(id, id === 2 ? { type: 'peng', discard: fiveWan } : { type: 'pass' }).accepted).toBe(true);
    }
    expect(engine.getPlayer(2).pengArea).toHaveLength(3);
    const afterPeng = structuredClone(engine.getContext());
    expect(engine.play(2, { type: 'discard', card: { suit: 'tiao', rank: 8 } }).accepted).toBe(true);
    if (!settlement) {
      const table = engine.getContext().table;
      expect(engine.play(table.currentPlayer, { type: 'discard', card: table.lastDrawn! }).accepted).toBe(true);
    }
    expect(settlement).toBeDefined();
    return { afterPeng, settlement, final: engine.getContext() };
  }
  expect(finish([1, 2, 3])).toEqual(finish([2, 1, 3]));
});
