import { expect, it } from 'vitest';
import { GameEngine } from '../engine';
import { createChickenRules } from '../config/chicken';
import { DEFAULT_SCORING_RULES } from '../config/scoring';
import { calcOwnedJiScore, chargeDiscards, calcResponsibilityJiAdjustments } from '../core/rules';
import { createSettlementPlayerCards } from '../core/settlement';
import { type DiscardRecord, type PlayerId } from '../types/game';
import type { Card } from '../types/card';

const chicken: Card = { suit: 'tiao', rank: 1 };
const bamboo: Card = { suit: 'tong', rank: 8 };
const ordinary: Card = { suit: 'wan', rank: 1 };
const rules = createChickenRules({ enabled: { followChong: true }, changJiCards: [chicken, bamboo] });
const scoring = { ...DEFAULT_SCORING_RULES, ji: { changJiScore: 2, jinJiMultiplier: 3, chongFengJiMultiplier: 2, fanPaiJiScore: 1 } };
const seats: PlayerId[] = [0, 1, 2, 3];

it('AC-01/02/12 固定种子重放五次出牌，核对事件、逐张标记与鸡分', () => {
  const engine = new GameEngine({ chickenRules: rules });
  engine.start({ seed: 110, dealer: 0, humanSeat: 1 });
  const { players, table } = engine.getContext();
  expect(players.map(p => p.hand.map(c => c.suit + c.rank))).toMatchSnapshot();
  const events: PlayerId[] = [];
  engine.on('chong_feng_ji', e => events.push(e.player));
  engine.on('action:request', e => {
    if (e.available.some((a: {type: string}) => a.type === 'pass') && table.currentPhase === 'response') {
      engine.play(e.player, { type: 'pass' });
    }
  });
  const sequence = [chicken, chicken, ordinary, bamboo, bamboo];
  sequence.forEach((card, i) => engine.play(seats[i % 4], { type: 'discard', card }));
  expect(table.discardRecords.map(r => r.card)).toEqual(sequence);
  expect(events).toEqual([0, 1, 3]);
  const shown = createSettlementPlayerCards(players, undefined, undefined, table.discardRecords, rules.changJiCards, true, true);
  expect(seats.map(id => shown[id].revealedJi.map(r => r.isChongFengJi))).toEqual([[true, false], [true], [], [true]]);
  expect(players.map(p => calcOwnedJiScore(p, table.discardRecords, false, undefined, scoring, rules).score)).toEqual([6, 4, 0, 4]);
  expect(calcOwnedJiScore(players[1], table.discardRecords, false, chicken, scoring, rules).score).toBe(12); // AC-08
  for (const enabled of [{ followChong: false }, { chongFengJi: false }, { changJi: false }]) {
    const config = createChickenRules({ enabled: { followChong: true, ...enabled } });
    expect(calcOwnedJiScore(players[1], table.discardRecords, false, undefined, scoring, config).score)
      .toBe(config.enabled.changJi ? 2 : 0); // AC-09/10
  }
});

function record(playerId: PlayerId, card: Card, afterMeld = false): DiscardRecord {
  return { playerId, card, afterMeld };
}
it.each([
  ['AC-04', [record(0, ordinary), record(0, chicken)], [1]],
  ['AC-05', [record(1, chicken, true)], [0]],
  ['AC-06', [record(0, chicken), record(1, chicken, true)], [0]],
  ['AC-07', [record(1, bamboo, true)], [0]],
] as const)('%s 碰杠后的首出仅保留全局首张资格', (_, records, expected) => {
  const charges = chargeDiscards(records, rules.changJiCards, true);
  expect(records.flatMap((r, i) => charges.has(r) ? [i] : [])).toEqual(expected);
});

it('AC-03 全桌首张被碰产生责任鸡，另一人仍可跟冲', () => {
  const records = [{ ...record(0, chicken), claimedBy: 2 as PlayerId, claimType: 'peng' as const }, record(1, chicken)];
  expect([...chargeDiscards(records, rules.changJiCards, true)]).toEqual([records[1]]);
  expect(calcResponsibilityJiAdjustments(records, undefined, scoring, rules)).toEqual({ 2: { 0: 2 } });
});
