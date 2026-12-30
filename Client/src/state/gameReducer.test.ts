import { describe, expect, it } from 'vitest';
import type { Card } from '@engine/types/card';
import type { DecisionSnapshot } from '@engine/types/snapshot';
import type { PlayerId, SettlementResult } from '@engine/types/game';
import { createInitialState, gameReducer, type UIState } from './gameReducer';

const wan3: Card = { suit: 'wan', rank: 3 };
const wan7: Card = { suit: 'wan', rank: 7 };
const wan1: Card = { suit: 'wan', rank: 1 };
const tiao2: Card = { suit: 'tiao', rank: 2 };

describe('报听公开状态', () => {
  it('按顺序记录报听和该次打出的牌', () => {
    const declared = gameReducer(makeStartedState(), { type: 'DECLARE_BAO_TING', player: 0 });
    const discarded = gameReducer(declared, { type: 'LOG_EVENT', player: 0, action: 'discard', card: wan3 });

    expect(discarded.logEntries).toMatchObject([
      { player: 0, action: 'bao_ting' },
      { player: 0, action: 'discard', card: wan3 },
    ]);
  });

  it('报听特效结束和后续摸牌后仍保留标记，新局会清除', () => {
    const initial = makeStartedState();
    const declared = gameReducer(initial, { type: 'DECLARE_BAO_TING', player: 2 });
    const drawn = gameReducer(declared, { type: 'DRAW', player: 1, card: wan7 });
    expect(drawn.players[2].isBaoTing).toBe(true);
    expect(drawn.players[1].isBaoTing).toBe(false);
    expect(gameReducer(drawn, { type: 'RESET' }).players[2].isBaoTing).toBe(false);
    expect(gameReducer(drawn, { type: 'INIT_GAME', hands: {0:[],1:[],2:[],3:[]}, wallRemaining: 56, dealer: 0 }).players[2].isBaoTing).toBe(false);
  });
});

function makePlayingStateWithHumanCards(...hand: Card[]): UIState {
  return gameReducer(createInitialState(), {
    type: 'INIT_GAME',
    hands: {
      0: hand,
      1: [],
      2: [],
      3: [],
    },
    wallRemaining: 90,
    dealer: 0,
  });
}

function makeStartedState({ dealer = 0 }: { dealer?: PlayerId } = {}): UIState {
  return gameReducer(createInitialState(), {
    type: 'INIT_GAME',
    hands: {
      0: [wan3, wan3, wan3, wan3],
      1: [wan3, wan7],
      2: [wan3, wan7],
      3: [wan3, wan7],
    },
    wallRemaining: 90,
    dealer,
  });
}

function makeDiscardedState({
  discarder,
  card,
}: {
  discarder: PlayerId;
  card: Card;
}): UIState {
  return gameReducer(makeStartedState(), {
    type: 'DISCARD',
    player: discarder,
    card,
  });
}

function makeStateWithPengAndHand(card: Card, ...hand: Card[]): UIState {
  const state = makePlayingStateWithHumanCards(...hand);
  return {
    ...state,
    players: state.players.map(player =>
      player.id === 0
        ? {
            ...player,
            pengCards: [card, card, card, tiao2, tiao2, tiao2],
            handCount: hand.length,
          }
        : player
    ),
  };
}

describe('gameReducer', () => {
  it('按照发牌批次逐步增加手牌并扣减牌墙', () => {
    const dealing = gameReducer(createInitialState(), {
      type: 'BEGIN_DEAL', dealer: 1, wallSize: 108,
    });
    const firstBatch = gameReducer(dealing, {
      type: 'DEAL_BATCH', player: 1, cards: [wan3, wan7, tiao2, wan3],
    });
    const selfBatch = gameReducer(firstBatch, {
      type: 'DEAL_BATCH', player: 0, cards: [wan7],
    });

    expect(dealing.phase).toBe('dealing');
    expect(firstBatch.players[1].handCount).toBe(4);
    expect(firstBatch.players[1].hand).toBeNull();
    expect(selfBatch.players[0].hand).toEqual([wan7]);
    expect(selfBatch.wallRemaining).toBe(103);
    expect(selfBatch.currentPlayer).toBe(0);
  });

  it('默认把本机玩家标记为 0 并允许指定其他 selfPlayerId', () => {
    const defaultState = createInitialState();
    expect(defaultState.selfPlayerId).toBe(0);
    expect(defaultState.players[0].isHuman).toBe(true);
    expect(defaultState.players[0].name).toBe('你');

    const shifted = createInitialState(2);
    expect(shifted.selfPlayerId).toBe(2);
    expect(shifted.players[0].isHuman).toBe(false);
    expect(shifted.players[0].name).toBe('玩家A');
    expect(shifted.players[2].isHuman).toBe(true);
    expect(shifted.players[2].name).toBe('你');
  });

  it('暂存每次触发的决策快照', () => {
    const state = makePlayingStateWithHumanCards(wan3);
    const snapshot = { decisionId: 1 } as DecisionSnapshot;

    const next = gameReducer(state, { type: 'RECORD_SNAPSHOT', snapshot });

    expect(next.snapshots).toEqual([snapshot]);
    expect(state.snapshots).toEqual([]);
  });

  it('按触发顺序排队播放牌局特效并可逐条移除', () => {
    const state = makePlayingStateWithHumanCards(wan3);
    const first = gameReducer(state, {
      type: 'SHOW_GAME_EFFECT',
      effect: { id: 1, kind: 'peng', player: 0, card: wan3 },
    });
    const second = gameReducer(first, {
      type: 'SHOW_GAME_EFFECT',
      effect: { id: 2, kind: 'hu', player: 1, card: wan7 },
    });

    expect(second.gameEffects.map(effect => effect.kind)).toEqual(['peng', 'hu']);
    expect(gameReducer(second, { type: 'DISMISS_GAME_EFFECT', id: 1 }).gameEffects).toEqual([
      { id: 2, kind: 'hu', player: 1, card: wan7 },
    ]);
  });

  it('冲锋鸡或责任鸡成立后持续保留单张标记，新局时清空', () => {
    const state = makePlayingStateWithHumanCards(wan3);
    const marked = gameReducer(state, {
      type: 'MARK_SPECIAL_CHICKEN',
      chicken: { kind: 'chong_feng_ji', playerId: 0, card: tiao2, zone: 'revealed' },
    });
    const afterDraw = gameReducer(marked, { type: 'DRAW', player: 1, card: wan7 });

    expect(afterDraw.specialChicken).toEqual({
      kind: 'chong_feng_ji', playerId: 0, card: tiao2, zone: 'revealed',
    });
    expect(gameReducer(afterDraw, { type: 'RESET' }).specialChicken).toBeNull();
  });

  it('把玩家刚摸到的牌保留在手牌最右侧并记录末尾位置', () => {
    const state = makePlayingStateWithHumanCards(wan7, tiao2);

    const next = gameReducer(state, { type: 'DRAW', player: 0, card: wan3 });

    expect(next.players[0].hand).toEqual([wan7, tiao2, wan3]);
    expect(next.lastDrawnIndex).toBe(2);
  });

  it('摸到重复牌时仍把新牌标记在最右侧', () => {
    const state = makePlayingStateWithHumanCards(wan3, wan7);

    const next = gameReducer(state, { type: 'DRAW', player: 0, card: wan3 });

    expect(next.players[0].hand).toEqual([wan3, wan7, wan3]);
    expect(next.lastDrawnIndex).toBe(2);
  });

  it('玩家出牌后重新整理剩余手牌', () => {
    const state = gameReducer(
      makePlayingStateWithHumanCards(wan7, tiao2),
      { type: 'DRAW', player: 0, card: wan3 },
    );

    const next = gameReducer(state, { type: 'DISCARD', player: 0, card: tiao2 });

    expect(next.players[0].hand).toEqual([wan3, wan7]);
    expect(next.lastDrawnIndex).toBeNull();
  });

  it('搓牌后整理手牌并同步刚摸牌的位置', () => {
    const drawn = gameReducer(
      makePlayingStateWithHumanCards(wan7, tiao2),
      { type: 'DRAW', player: 0, card: wan3 },
    );

    const next = gameReducer(drawn, {
      type: 'DEBUG_SWAP_CARD', player: 0, index: 2, card: wan1,
    });

    expect(next.players[0].hand).toEqual([wan1, wan7, tiao2]);
    expect(next.lastDrawnIndex).toBe(0);
  });

  it('把弃牌追加到对应玩家牌河并只高亮最新弃牌者', () => {
    const started = gameReducer(createInitialState(), {
      type: 'INIT_GAME',
      hands: { 0: [wan3], 1: [wan7], 2: [], 3: [] },
      wallRemaining: 90,
      dealer: 1,
    });
    const first = gameReducer(started, { type: 'DISCARD', player: 1, card: wan7 });
    const second = gameReducer(first, { type: 'DISCARD', player: 0, card: wan3 });
    expect(second.players[1].discards).toEqual([wan7]);
    expect(second.players[0].discards).toEqual([wan3]);
    expect(second.players[1].lastDiscard).toBeNull();
    expect(second.players[0].lastDiscard).toEqual(wan3);
    expect(second.pendingDiscard).toEqual({ playerId: 0, card: wan3, status: 'waiting' });
  });

  it('本地弃牌日志记录已追加的牌河槽位', () => {
    const discarded = makeDiscardedState({ discarder: 3, card: wan3 });
    const logged = gameReducer(discarded, { type: 'LOG_EVENT', player: 3, action: 'discard', card: wan3 });
    expect(logged.logEntries.at(-1)?.discardPoolIndex).toBe(0);
  });

  it('无人响应后让放大弃牌归位，被响应后则从牌河移除', () => {
    const discarded = makeDiscardedState({ discarder: 3, card: wan3 });
    const unclaimed = gameReducer(discarded, { type: 'DRAW', player: 0, card: wan7 });
    expect(unclaimed.pendingDiscard).toEqual({ playerId: 3, card: wan3, status: 'returning' });
    expect(unclaimed.players[3].discards).toEqual([wan3]);
    expect(unclaimed.players[3].lastDiscard).toBeNull();

    const claimed = gameReducer(discarded, { type: 'CLAIM_PENDING_DISCARD' });
    expect(claimed.pendingDiscard).toBeNull();
    expect(claimed.players[3].discards).toEqual([]);
    expect(claimed.discardPool).toEqual([]);
  });

  it('碰只从原弃牌者牌河撤回最后一张牌', () => {
    const discarded = makeDiscardedState({ discarder: 3, card: wan3 });
    const next = gameReducer(discarded, { type: 'PENG', player: 0, card: wan3 });
    expect(next.players[3].discards).toEqual([]);
    expect(next.players[3].lastDiscard).toBeNull();
    expect(next.currentPlayer).toBe(0);
    expect(next.pendingDiscard).toBeNull();
  });

  it('只有明杠撤回来源弃牌，暗杠和补杠保留牌河', () => {
    const discarded = makeDiscardedState({ discarder: 2, card: wan3 });
    const ming = gameReducer(discarded, {
      type: 'GANG', player: 0, card: wan3, gangType: 'ming',
    });
    expect(ming.players[2].discards).toEqual([]);
    expect(ming.currentPlayer).toBe(0);
    expect(ming.pendingDiscard).toBeNull();
    const an = gameReducer(discarded, {
      type: 'GANG', player: 0, card: wan3, gangType: 'an',
    });
    expect(an.players[2].discards).toEqual([wan3]);
    expect(an.currentPlayer).toBe(0);
    const bu = gameReducer(discarded, {
      type: 'GANG', player: 0, card: wan3, gangType: 'bu',
    });
    expect(bu.players[2].discards).toEqual([wan3]);
    expect(bu.currentPlayer).toBe(0);
  });

  it('按庄家、摸牌、碰杠迁移当前出牌者并在结算时清空', () => {
    const started = makeStartedState({ dealer: 2 });
    expect(started.currentPlayer).toBe(2);
    const drawn = gameReducer(started, { type: 'DRAW', player: 1, card: wan7 });
    expect(drawn.currentPlayer).toBe(1);
    const peng = gameReducer(makeDiscardedState({ discarder: 3, card: wan3 }), {
      type: 'PENG', player: 0, card: wan3,
    });
    expect(peng.currentPlayer).toBe(0);
    const settled = gameReducer(drawn, {
      type: 'SETTLE', result: {} as SettlementResult,
    });
    expect(settled.currentPlayer).toBeNull();
  });

  it('ACTION_REQUEST 保存 response 模式，ACTION_DONE 清理模式', () => {
    const requested = gameReducer(createInitialState(), {
      type: 'ACTION_REQUEST',
      player: 0,
      decisionId: 1,
      available: [{ type: 'pass' }],
      mode: 'response',
    });

    expect(requested.promptMode).toBe('response');
    expect(gameReducer(requested, { type: 'ACTION_DONE' }).promptMode).toBeNull();
  });

  it('ACTION_REQUEST 只为 selfPlayerId 展示人工提示', () => {
    const state = createInitialState(2);
    const ignored = gameReducer(state, {
      type: 'ACTION_REQUEST',
      player: 0,
      decisionId: 1,
      available: [{ type: 'pass' }],
      mode: 'response',
    });
    const requested = gameReducer(ignored, {
      type: 'ACTION_REQUEST',
      player: 2,
      decisionId: 2,
      available: [{ type: 'pass' }],
      mode: 'response',
    });

    expect(ignored.waitingForHuman).toBe(false);
    expect(ignored.availableActions).toEqual([]);
    expect(requested.waitingForHuman).toBe(true);
    expect(requested.availableActions).toEqual([{ type: 'pass' }]);
    expect(requested.decisionId).toBe(2);
    expect(requested.promptRevision).toBe(1);
  });

  it('重开后即使决策编号重复，也会生成新的交互请求版本', () => {
    const firstRequest = gameReducer(createInitialState(), {
      type: 'ACTION_REQUEST',
      player: 0,
      decisionId: 1,
      available: [{ type: 'bao_ting', card: { suit: 'tiao', rank: 7 } }],
      mode: 'discard',
    });
    const reset = gameReducer(firstRequest, { type: 'RESET' });
    const nextRequest = gameReducer(reset, {
      type: 'ACTION_REQUEST',
      player: 0,
      decisionId: 1,
      available: [{ type: 'bao_ting', card: { suit: 'tiao', rank: 7 } }],
      mode: 'discard',
    });

    expect(reset.promptRevision).toBe(1);
    expect(nextRequest.decisionId).toBe(1);
    expect(nextRequest.promptRevision).toBe(2);
  });

  it('selfPlayerId 摸牌和出牌时更新本机手牌提示状态', () => {
    const started = gameReducer(createInitialState(2), {
      type: 'INIT_GAME',
      hands: {
        0: [wan3],
        1: [wan7],
        2: [wan7, tiao2],
        3: [],
      },
      wallRemaining: 90,
      dealer: 2,
    });
    const drawn = gameReducer(started, { type: 'DRAW', player: 2, card: wan3 });
    const selected = gameReducer(drawn, { type: 'SELECT_CARD', index: 1 });
    const discarded = gameReducer(selected, { type: 'DISCARD', player: 2, card: tiao2 });

    expect(started.players[0].hand).toBeNull();
    expect(started.players[2].hand).toEqual([wan7, tiao2]);
    expect(drawn.lastDrawnIndex).toBe(2);
    expect(discarded.players[2].hand).toEqual([wan3, wan7]);
    expect(discarded.lastDrawnIndex).toBeNull();
    expect(discarded.selectedCardIndex).toBeNull();
  });

  it('SETTLE 清理完整交互提示状态，RESET 不保留旧提示模式', () => {
    const requested = gameReducer(createInitialState(), {
      type: 'ACTION_REQUEST',
      player: 0,
      decisionId: 1,
      available: [{ type: 'pass' }],
      mode: 'response',
    });
    const selected = gameReducer(requested, { type: 'SELECT_CARD', index: 0 });

    const settled = gameReducer(selected, {
      type: 'SETTLE',
      result: {} as SettlementResult,
    });

    expect(settled.waitingForHuman).toBe(false);
    expect(settled.promptMode).toBeNull();
    expect(settled.availableActions).toEqual([]);
    expect(settled.selectedCardIndex).toBeNull();
    expect(gameReducer(requested, { type: 'RESET' }).promptMode).toBeNull();
  });

  it('SETTLE 将结算中的四家最终手牌公开到牌桌', () => {
    const state = makeStartedState();
    const hands: Record<PlayerId, Card[]> = {
      0: [wan3],
      1: [wan7, tiao2],
      2: [tiao2],
      3: [wan3, wan7],
    };
    const playerCards = ([0, 1, 2, 3] as PlayerId[]).reduce((cards, id) => {
      cards[id] = {
        id,
        hand: hands[id],
        pengArea: [],
        gangArea: [],
        revealedJi: [],
      };
      return cards;
    }, {} as SettlementResult['playerCards']);

    const settled = gameReducer(state, {
      type: 'SETTLE',
      result: { playerCards } as SettlementResult,
    });

    for (const player of settled.players) {
      expect(player.hand).toEqual(hands[player.id]);
      expect(player.handCount).toBe(hands[player.id].length);
    }
  });

  it('明杠从手牌删除三张同牌，保留额外同牌和其他牌，并加入杠区', () => {
    const state = makePlayingStateWithHumanCards(wan3, wan3, wan3, wan3, wan7);

    const next = gameReducer(state, {
      type: 'GANG',
      player: 0,
      card: wan3,
      gangType: 'ming',
      fromPlayer: 2,
    });

    expect(next.players[0].hand).toEqual([wan3, wan7]);
    expect(next.players[0].handCount).toBe(next.players[0].hand?.length);
    expect(next.players[0].gangEntries).toEqual([
      { cards: [wan3, wan3, wan3, wan3], type: 'ming', fromPlayer: 2 },
    ]);
    expect(state.players[0].hand).toHaveLength(5);
  });

  it('暗杠从手牌删除四张同牌', () => {
    const state = makePlayingStateWithHumanCards(wan3, wan3, wan3, wan3, wan7);

    const next = gameReducer(state, {
      type: 'GANG',
      player: 0,
      card: wan3,
      gangType: 'an',
    });

    expect(next.players[0].hand).toEqual([wan7]);
    expect(next.players[0].handCount).toBe(next.players[0].hand?.length);
    expect(next.players[0].gangEntries[0]).toEqual({
      cards: [wan3, wan3, wan3, wan3],
      type: 'an',
    });
  });

  it('补杠只删除一张手牌并只移除对应原碰牌组', () => {
    const state = makeStateWithPengAndHand(wan3, wan3, wan7);

    const next = gameReducer(state, {
      type: 'GANG',
      player: 0,
      card: wan3,
      gangType: 'bu',
    });

    expect(next.players[0].hand).toEqual([wan7]);
    expect(next.players[0].handCount).toBe(next.players[0].hand?.length);
    expect(next.players[0].pengCards).toEqual([tiao2, tiao2, tiao2]);
    expect(next.players[0].gangEntries[0]).toEqual({
      cards: [wan3, wan3, wan3, wan3],
      type: 'bu',
    });
    expect(state.players[0].pengCards).toEqual([wan3, wan3, wan3, tiao2, tiao2, tiao2]);
  });
});

describe('杠牌展示随响应窗口收束', () => {
  const kong = { id: 9, kind: 'gang', gangType: 'an', player: 0, card: wan3 } as const;
  function afterDiscard() {
    const held = gameReducer(makeStartedState(), { type: 'SHOW_GAME_EFFECT', effect: kong });
    const drawn = gameReducer(held, { type: 'DRAW', player: 0, card: wan7 });
    return gameReducer(drawn, { type: 'DISCARD', player: 0, card: wan7 });
  }

  it('补摸、出牌和个别玩家响应均保留牌阵，下家摸牌或认碰后收起', () => {
    const state = gameReducer(afterDiscard(), { type: 'ACTION_DONE' });
    expect(state.activeKong).toEqual(kong);
    expect(state.gameEffects).toEqual([]);
    expect(gameReducer(state, { type: 'DRAW', player: 1, card: wan1 }).activeKong).toBeNull();
    expect(gameReducer(state, { type: 'PENG', player: 1, card: wan7 }).activeKong).toBeNull();
    const next = { ...kong, id: 10, gangType: 'ming', player: 2, sourcePlayer: 0, card: wan7 } as const;
    expect(gameReducer(state, { type: 'SHOW_GAME_EFFECT', effect: next }).activeKong).toEqual(next);
  });

  it('杠上炮在结算到达后沿用原牌阵，最后一位赢家播放结束时清场', () => {
    let state = afterDiscard();
    for (const player of [1, 2] as const) {
      state = gameReducer(state, { type: 'SHOW_GAME_EFFECT', effect: {
        id: 10 + player, kind: 'gang_shang_pao', player, sourcePlayer: 0, card: wan7,
      } });
    }
    state = gameReducer(state, { type: 'SETTLE', result: { paymentType: 'dianpao', dianPaoPlayer: 0 } as SettlementResult });
    expect(state.activeKong).toEqual(kong);
    state = gameReducer(state, { type: 'DISMISS_GAME_EFFECT', id: 11 });
    expect(state.activeKong).toEqual(kong);
    expect(gameReducer(state, { type: 'DISMISS_GAME_EFFECT', id: 12 }).activeKong).toBeNull();
    expect(gameReducer(afterDiscard(), { type: 'RESET' }).activeKong).toBeNull();
  });

  it('BEGIN_DEAL 记录开局庄家与种子，杠后仅在收到 DRAW 时更新牌尾补摸计数', () => {
    const dealing = gameReducer(createInitialState(), {
      type: 'BEGIN_DEAL',
      seed: 42,
      dealer: 2,
      wallSize: 108,
    });
    expect(dealing.opening).toEqual({ dealer: 2, seed: 42 });
    expect(dealing.wallTailDraws).toBe(0);

    const playing = gameReducer(dealing, {
      type: 'INIT_GAME',
      dealer: 2,
      wallRemaining: 55,
      hands: {
        0: [wan3, wan3, wan3, wan3, wan7],
        1: [],
        2: [],
        3: [],
      },
    });
    const afterGang = gameReducer(playing, {
      type: 'GANG',
      player: 0,
      card: wan3,
      gangType: 'an',
    });
    expect(afterGang.wallTailDraws).toBe(0);

    const afterDraw = gameReducer(afterGang, {
      type: 'DRAW',
      player: 0,
      card: wan1,
    });
    expect(afterDraw.wallTailDraws).toBe(1);
  });
});
