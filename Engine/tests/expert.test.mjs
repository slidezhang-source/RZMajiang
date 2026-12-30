import assert from 'node:assert/strict';
import { test } from 'vitest';
import { GameEngine } from '@engine/engine';
import { createPlayer, createSeededRandom, shuffle } from '@engine/core/table';
import { getPlayerTingCards, getAvailableActions } from '@engine/core/rules';
import { createDecisionSnapshot } from '@engine/snapshot';
import { allCards, cardKey } from '@engine/types/card';
import { DEFAULT_RULE_PRESET as preset } from '../../Client/src/rules/ruleProfiles';
import { decideExpert } from '../agent/expert/index';
import { countsOf, distance, tileId } from '../agent/expert/shape';
import { search } from '../agent/expert/search';
import { unseenCounts, readTable } from '../agent/expert/table';
import { createAgentDecisionRequest } from '@engine/agent/protocol';
import { chooseFallbackCandidate } from '@engine/agent/fallback';
import { decideGuizhou } from '../../Agent/algorithm';
import { GameSession } from '../../Server/GameSession';
import { GameRoom } from '../../Server/GameRoom';
import { AI_HINT_STRATEGY_OPTIONS } from '../../Client/src/agent/agentHint';
import { createPlayerDecisionConfigs } from '../../Client/src/agent/config';
import { decideWithLocalAlgorithm } from '../../Client/src/agent/localAlgorithmDecision';
import { AgentOrchestrator } from '../../Client/src/agent/AgentOrchestrator';

const cards = (w, t = '', b = '') => [w, t, b].flatMap((ranks, s) =>
  [...ranks].map(r => ({ rank: Number(r), suit: ['wan','tiao','tong'][s] })));
const discard = card => ({ type: 'discard', card });
function position(hand, extra = {}, wall = 30) {
  const players = [0,1,2,3].map(createPlayer);
  Object.assign(players[0], { hand, gameRules: preset.gameRules, discardHistory: cards('9') }, extra);
  const table = { currentPlayer: 0, currentPhase: 'discard', dealer: 0, turnCount: 10,
    gameRules: preset.gameRules, wall: Array(wall).fill(null), lastDrawn: hand.at(-1) };
  const context = { table, players };
  return createDecisionSnapshot(context, 0, getAvailableActions(players[0], table, context), 11, preset.scoringRules.enabledPatterns);
}
const lines = s => search(readTable(s), s.availableActions);
const cut = (s, key) => lines(s).find(l => l.action.type === 'discard' && cardKey(l.action.card) === key);

test('见杠五默认策略、引擎分发、单机提示、托管与联机决策使用专家', async () => {
  assert.equal(preset.id, 'jian-gang-five');
  assert.deepEqual(AI_HINT_STRATEGY_OPTIONS, [{ profile: 'expert', label: '专家' }]);
  const configs = createPlayerDecisionConfigs(() => 'balanced');
  assert.ok(Object.values(configs).every(c => c.profile === 'expert' && c.strategyVersion === 'guizhou-expert-v1'));
  const room = new GameRoom('123456', { id: 'host', send() {} }, '房主');
  room.addBot(0);
  assert.ok(room.roomStateFor(0).seats.filter(Boolean).every(seat => seat.strategy === 'expert'));
  const game = new GameSession({ playerIds: () => [], sendGameEvent() {}, sendState() {}, decisionRequired() {} }, preset);
  game.start(143);
  const s = [0,1,2,3].map(id => game.getPendingDecision(id)).find(Boolean);
  const original = structuredClone(s);
  const local = decideWithLocalAlgorithm(s, configs[0], 'test');
  assert.equal(local.response.model, 'guizhou-expert-v1');
  assert.equal(local.actionId, local.response.actionId);
  assert.match(local.response.rationale, /^专家/);
  const hint = new AgentOrchestrator({ decide() { assert.fail('本地提示不应发起模型请求'); } },
    { sessionId: 'test', strategyForPlayer: () => configs[0] });
  const suggested = await hint.decide(s, new AbortController().signal);
  assert.equal(suggested.source, 'algorithm');
  assert.deepEqual(suggested.action, local.action);
  const request = createAgentDecisionRequest({ requestId: 'r', sessionId: 't', snapshot: s, strategy: configs[0] });
  assert.equal(decideGuizhou(request).actionId, local.actionId);
  assert.equal(chooseFallbackCandidate(s, 'expert').actionId, local.actionId);
  assert.deepEqual(s, original);
  assert.equal(local.action.type, 'discard');
  assert.ok(game.submitFallback(s.playerId, s.decisionId).accepted);
  assert.deepEqual(game.getPlayerView(s.playerId).discardRecords.at(-1).card, local.action.card);
  assert.equal(game.submitFallback(s.playerId, s.decisionId).accepted, false);
});

test('暗手向听对照引擎，四张可作两对，地龙只在开关允许时生效', () => {
  const random = createSeededRandom(99);
  for (let i = 0; i < 500; i++) {
    const fixed = i % 5;
    const player = createPlayer(0);
    player.hand = shuffle(allCards(), random).slice(0, 13 - 3 * fixed);
    player.pengArea = cards('111222333444'.slice(0, 3 * fixed));
    const d = distance(countsOf(player.hand), { fixed, fixedSuits: 0, dragon: -1 });
    const actual = getPlayerTingCards(player, { enabledPatterns: { diLong: false } });
    if (actual.length) assert.equal(d, 0);
    if (!d && !player.hand.some(c => countsOf(player.hand)[tileId(c)] === 4)) assert.ok(actual.length);
  }
  const dragon = position(cards('111144', '2277', '5589'));
  assert.equal(cut(dragon, 'T9').distance, 0);
  assert.equal(cut(dragon, 'T9').ron, 3);
  const earth = position(cards('2255', '3399', '118'), { pengArea: cards('777') });
  assert.equal(cut(earth, 'T8').ron, 1);
  earth.enabledPatterns.diLong = false;
  assert.ok(cut(earth, 'T8').distance > 0);
});

test('碰走的弃牌只统计一次，抢杠的第四张计入已知牌', () => {
  const s = position(cards('123456789', '234', '57'));
  s.opponents[0].pengArea = cards('', '', '111');
  s.discardsByPlayer[2] = cards('', '', '1');
  const tile = s.discardsByPlayer[2][0];
  const i = tileId(tile);
  assert.equal(unseenCounts(s)[i], 1);
  s.discardRecords = [{ card: tile, playerId: 2, claimedBy: 1, claimType: 'peng' }];
  assert.equal(unseenCounts(s)[i], 1);
  s.decisionContext = { kind: 'discard_response', robbingKong: true, discard: { playerId: 1, card: tile } };
  assert.equal(unseenCounts(s)[i], 0);
});

test('平胡自摸、杠后通行证、报听锁牌和打光的听张分别处理', () => {
  const hand = cards('123456', '23455', '789');
  const s = position(hand);
  const ready = cut(s, 'T9');
  assert.equal(ready.distance, 0);
  assert.equal(ready.live, 7);
  assert.equal(ready.ron, 0);
  const gang = position(cards('456', '23455', '789'), { gangArea: [{ type: 'an', cards: cards('1111') }] });
  assert.equal(cut(gang, 'T9').ron, 7);
  s.discardsByPlayer[1] = cards('', '', '6666999');
  const dead = cut(s, 'T9');
  assert.equal(dead.distance, 0);
  assert.equal(dead.live, 0);
  const first = position(cards('1234569', '23455', '78'), { discardHistory: [] }, 55);
  assert.equal(decideExpert(first).action.type, 'bao_ting');
  const locked = position(cards('123456', '23455', '781'), { isBaoTing: true, hasBaoTing: true });
  assert.deepEqual(decideExpert(locked).action, discard(locked.self.hand.at(-1)));
});

test('强制胡、可过的抢杠胡、接炮和可自摸时均返回原候选', () => {
  const s = position(cards('123456', '23455', '789'));
  assert.equal(decideExpert(s).action.type, 'hu');
  for (const robbingKong of [false, true]) {
    const hu = { type: 'hu', source: 'discard', fromPlayer: 1, card: cards('1')[0], robbingKong };
    s.availableActions = [{ type: 'pass' }, hu];
    s.phase = 'response';
    assert.equal(decideExpert(s).action, hu);
    s.availableActions = [hu];
    assert.equal(decideExpert(s).action, hu);
  }
});

test('暗杠补摸与碰后强制弃牌均按真实手牌长度推演，拒绝破坏龙七对的杠', () => {
  const s = position(cards('1111456', '23455', '78'));
  assert.equal(decideExpert(s).action.type, 'an_gang');
  const pairs = position(cards('111144', '2277', '5589'));
  assert.equal(decideExpert(pairs).action.type, 'discard');
  const claim = position(cards('11' + '4569', '23455', '78'));
  const tile = claim.self.hand[0];
  const from = { playerId: 1, card: tile };
  claim.phase = 'response';
  claim.decisionContext = { kind: 'discard_response', discard: from };
  claim.discardsByPlayer[1] = [tile];
  claim.availableActions = [{ type: 'pass' }, { type: 'peng', discard: tile, respondingTo: from }];
  const best = lines(claim)[0];
  assert.equal(best.action.type, 'peng');
  assert.equal(best.distance, 0);
  assert.equal(best.cut, tileId(cards('9')[0]));
});

test('只读取公平快照，改变种子标识或手牌存放顺序不会改变所选牌', () => {
  const s = position(cards('1234569', '23455', '78'));
  const alternate = structuredClone(s);
  alternate.decisionId = 901;
  alternate.self.hand.reverse();
  alternate.availableActions.reverse();
  const expected = decideExpert(s).action;
  assert.deepEqual(decideExpert(alternate).action, expected);
});

test('真实引擎多局运行，检查未知牌守恒、合法性、零和、换牌及缺门兼容', () => {
  for (let seed = 0; seed < 16; seed++) {
    const options = seed < 12 ? preset : { ...preset,
      gameRules: { ...preset.gameRules, mode: seed % 2 ? 'three' : 'two', missingSuit: true },
      openingExchange: { mode: 'equal', count: 3, source: 'players', sameSuit: true } };
    const game = new GameEngine(options);
    const queue = [];
    let result;
    game.on('action:request', ({ snapshot }) => queue.push(snapshot));
    game.on('game:over', event => { result = event.result; });
    game.start({ humanSeat: 1, seed });
    for (let step = 0; step < 300 && !result; step++) {
      const snapshot = queue.shift();
      assert.ok(snapshot);
      assert.ok(snapshot.opponents.every(p => !('hand' in p)));
      assert.ok(!('wall' in snapshot));
      assert.equal(unseenCounts(snapshot).reduce((a,b) => a+b),
        snapshot.wallRemaining + snapshot.opponents.reduce((n, p) => n + p.handCount, 0));
      const decision = decideExpert(snapshot);
      assert.ok(Number.isFinite(decision.confidence));
      if (snapshot.phase !== 'exchange') assert.equal(decision.action, snapshot.availableActions[decision.index]);
      assert.ok(game.play(snapshot.playerId, decision.action).accepted);
    }
    assert.ok(result);
    assert.equal(Object.values(result.totals).reduce((a,b) => a+b), 0);
  }
});

test('牌墙耗尽时按查叫最高分保听，不追逐已无法摸到的活张', () => {
  const s = position(cards('1113336668889', '5'), { discardHistory: cards('4') }, 0);
  s.discardsByPlayer[1] = cards('7777999');
  const pure = cut(s, 't5');
  const mixed = cut(s, 'w9');
  assert.equal(pure.distance, 0);
  assert.equal(pure.live, 0);
  assert.equal(mixed.distance, 0);
  assert.ok(mixed.live > 0);
  assert.ok(pure.score > mixed.score);
  assert.deepEqual(decideExpert(s).action, discard(cards('', '5')[0]));
});

test('补杠去掉原碰组，明杠只收一份杠分，杠后弃牌增加风险', () => {
  const tile = cards('1')[0];
  const bu = position(cards('456', '23455', '78').concat(tile), { pengArea: cards('111') });
  const added = lines(bu).find(l => l.action.type === 'bu_gang');
  assert.equal(added.distance, 0);
  assert.equal(added.ron, 8);
  const ming = position(cards('111456', '23455', '78'));
  const from = { playerId: 1, card: tile };
  ming.phase = 'response';
  ming.discardsByPlayer[1] = [tile];
  ming.decisionContext = { kind: 'discard_response', discard: from };
  ming.availableActions = [{ type: 'pass' }, { type: 'ming_gang', discard: tile, respondingTo: from }];
  const exposed = lines(ming).find(l => l.action.type === 'ming_gang');
  assert.equal(exposed.distance, 0);
  assert.equal(exposed.ron, 8);
  assert.ok(added.score > exposed.score);
  const before = cut(bu, 'w1');
  bu.afterKong = true;
  assert.ok(cut(bu, 'w1').risk > before.risk);
});

test('对手报听和弃牌历史会影响防守，打过的同名牌仍保留点炮风险', () => {
  const s = position(cards('1234569', '23455', '78'));
  const ordinary = readTable(s).loss(4, 'discard');
  s.opponents[0].isBaoTing = true;
  const declared = readTable(s).loss(4, 'discard');
  s.discardsByPlayer[1] = cards('5');
  const repeat = readTable(s).loss(4, 'discard');
  assert.ok(declared > ordinary && repeat > 0 && repeat < declared);
});

test('首摸十三烂直接声明且不推测私有听张', () => {
  const s = position(cards('13579', '13579', '2468'), { discardHistory: [] });
  assert.ok(s.availableActions.some(a => a.shiSanLan));
  assert.equal(decideExpert(s).action.shiSanLan, true);
});
