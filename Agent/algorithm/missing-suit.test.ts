import { describe, expect, it } from 'vitest';
import { GameEngine, RandomAI } from '../../Engine/engine';
import { chooseExchange, exchangeCandidates } from '../../Engine/agent/exchange';
import { chooseFallbackCandidate } from '../../Engine/agent/fallback';
import { createAgentCandidates, createAgentDecisionRequest, resolveAgentStrategyConfig } from '../../Engine/agent/protocol';
import type { AgentStrategyProfile } from '../../Engine/agent/types';
import { validateGameRules } from '../../Engine/config/game';
import { validateExchangeCards } from '../../Engine/config/exchange';
import { cardKey, type Card, type Suit } from '../../Engine/types/card';
import type { SettlementResult } from '../../Engine/types/game';
import type { DecisionSnapshot } from '../../Engine/types/snapshot';
import { decideGuizhou } from './guizhou';

const tiles = (suit: Suit, ...ranks: number[]): Card[] => ranks.map(rank => ({ suit, rank }));
const w = (...ranks: number[]) => tiles('wan', ...ranks);
const t = (...ranks: number[]) => tiles('tiao', ...ranks);
const c = (...ranks: number[]) => tiles('tong', ...ranks);
const rules = { ...validateGameRules(), missingSuit: true };
const profiles: AgentStrategyProfile[] = ['conservative', 'balanced', 'high_variance'];

function fixture(hand: Card[]): DecisionSnapshot {
  return {
    gameRules: rules, snapshotVersion: 2, decisionId: 1, playerId: 0, dealer: 0,
    currentPlayer: 0, phase: 'discard', turnCount: 20, wallRemaining: 8,
    self: { id: 0, hand, pengArea: [], gangArea: [], isBaoTing: false, hasBaoTing: false, hasTongXingZheng: false },
    opponents: [], discardsByPlayer: { 0: [], 1: [], 2: [], 3: [] },
    decisionContext: { kind: 'self_turn', drawnCard: hand.at(-1) ?? null },
    availableActions: [...new Map(hand.map(card => [cardKey(card), { type: 'discard', card } as const])).values()],
  };
}

function algorithm(snapshot: DecisionSnapshot, profile: AgentStrategyProfile) {
  const request = createAgentDecisionRequest({ requestId: 'test', sessionId: 'test', snapshot,
    strategy: resolveAgentStrategyConfig({ profile, decisionMode: 'algorithm' }) });
  const { actionId } = decideGuizhou(request);
  return request.candidates.find(c => c.actionId === actionId)?.action;
}

function picks(snapshot: DecisionSnapshot) {
  return profiles.flatMap(profile => [algorithm(snapshot, profile), chooseFallbackCandidate(snapshot, profile).action])
    .concat([new RandomAI().onActionRequest(snapshot) as DecisionSnapshot['availableActions'][number]]);
}

describe('缺一门 AI', () => {
  it('牌墙见底时即使清门牌是常鸡，所有策略仍打出唯一第三门', () => {
    const s = fixture([...w(1,1,2,2,3,3,4), ...c(3,3,4,4,5,5), ...t(1)]);
    s.wallRemaining = 0;
    for (const action of picks(s)) expect(action).toEqual({ type: 'discard', card: t(1)[0] });
  });

  it('第三门是一对时也会开始清门，不会为保七对拖延', () => {
    const s = fixture([...w(1,1,2,2,3,3), ...t(4,4,5,5,6,6), ...c(8,8)]);
    for (const action of picks(s)) expect(action).toEqual({ type: 'discard', card: c(8)[0] });
  });

  it('不碰杠唯一可清的花色；关闭规则后均衡托管仍可杠', () => {
    const s = fixture([...w(1,2,3,4,5,6), ...t(4,5,6,9), ...c(8,8,8)]);
    s.phase = 'response';
    s.currentPlayer = 1;
    const discard = c(8)[0];
    const respondingTo = { playerId: 1 as const, card: discard };
    s.decisionContext = { kind: 'discard_response', discard: respondingTo };
    s.availableActions = [{ type: 'peng', discard, respondingTo }, { type: 'ming_gang', discard, respondingTo }, { type: 'pass' }];
    for (const action of picks(s)) expect(action?.type).toBe('pass');
    expect(chooseFallbackCandidate({ ...s, gameRules: { ...rules, missingSuit: false } }, 'balanced').action.type).toBe('ming_gang');
  });

  it('拒绝把第三门暗杠锁死；已在第一门的补杠仍保留', () => {
    const s = fixture([...w(1,2,3,6,6), ...t(2), ...c(8,8,8,8)]);
    s.self.pengArea = w(1,1,1);
    s.self.gangArea = [{ type: 'an', cards: t(8,8,8,8) }];
    const anGang = { type: 'an_gang' as const, cards: c(8,8,8,8) as [Card,Card,Card,Card] };
    s.availableActions.unshift(anGang);
    for (const action of picks(s)) expect(action).toEqual({ type: 'discard', card: c(8)[0] });
    s.availableActions.unshift({ type: 'bu_gang', card: w(1)[0] });
    expect(new RandomAI().onActionRequest(s).type).toBe('bu_gang');
  });

  it('合法胡牌优先，且允许通过报听打掉第三门', () => {
    const s = fixture([...w(1,2,3,4,5,6,7,8,9), ...t(1,1,1,2), ...c(8)]);
    const baoTing = { type: 'bao_ting' as const, card: c(8)[0] };
    s.availableActions.push(baoTing);
    expect(algorithm(s, 'high_variance')).toEqual(baoTing);
    const won = fixture([...w(1,2,3,4,5,6,7,8,9), ...t(1,1,1,2,2)]);
    won.availableActions.push({ type: 'hu', source: 'self_draw', card: t(2)[0] });
    for (const action of picks(won)) expect(action?.type).toBe('hu');
  });

  it('开局换牌把清门纳入采样择优，且只提交合法牌包', () => {
    const s = fixture([...w(1,2,3,4,5,6), ...t(1,2,3,4,5,6), ...c(8,8)]);
    s.phase = 'exchange';
    s.openingExchange = { mode: 'equal', count: 2, sameSuit: true, source: 'wall' };
    s.decisionContext = { kind: 'opening_exchange' };
    const candidates = exchangeCandidates(s);
    expect(candidates).toContainEqual({ type: 'exchange', cards: c(8,8) });
    const { action } = chooseExchange(s, 'high_variance', candidates);
    expect(action.cards).toEqual(c(8,8));
    expect(validateExchangeCards(s.self.hand, action.cards, s.openingExchange)).toBeNull();
  });

  it('固定种子的托管对局，清门策略减少流局花猪', () => {
    function replay(missingSuitStrategy: boolean) {
      let pigs = 0;
      for (let seed = 101; seed <= 106; seed++) {
        const engine = new GameEngine({ gameRules: rules });
        const pending: DecisionSnapshot[] = [];
        let result: SettlementResult | undefined;
        engine.on('action:request', event => pending.push(event.snapshot));
        engine.on('settlement', event => { result = event.result; });
        engine.start({ humanSeat: 1, seed });
        for (let steps = 0; !result && pending.length && steps < 500; steps++) {
          const snapshot = pending.shift()!;
          const action = chooseFallbackCandidate(missingSuitStrategy ? snapshot : {
            ...snapshot, gameRules: { ...rules, missingSuit: false },
          }, 'high_variance', createAgentCandidates(snapshot)).action;
          expect(engine.play(snapshot.playerId, action).accepted).toBe(true);
        }
        expect(result).toBeDefined();
        if (result?.paymentType === 'liuju') pigs += result.flowerPigPlayers?.length ?? 0;
      }
      return pigs;
    }
    const withGuard = replay(true);
    const withoutGuard = replay(false);
    expect(withGuard, `六个固定种子：清门筛选 ${withGuard} 个花猪，原排序 ${withoutGuard} 个`).toBeLessThan(withoutGuard);
  });
});
