import type { Action } from './types/action';
import type { Card } from './types/card';
import type { GameContext, GangEntry, PlayerId, PlayerState } from './types/game';
import {
  DECISION_SNAPSHOT_VERSION,
  EXCHANGE_SNAPSHOT_VERSION,
  type DecisionAction,
  type DecisionContext,
  type DecisionPhase,
  type DecisionPlayerSnapshot,
  type DecisionSnapshot,
  type DiscardReference,
  type PublicPlayerSnapshot,
} from './types/snapshot';

function cloneCard(card: Card): Card {
  return { ...card };
}

function cloneCards(cards: Card[]): Card[] {
  return cards.map(cloneCard);
}

function cloneGangArea(entries: GangEntry[]): GangEntry[] {
  return entries.map(entry => ({
    type: entry.type,
    cards: cloneCards(entry.cards),
    ...(entry.fromPlayer !== undefined ? { fromPlayer: entry.fromPlayer } : {}),
  }));
}

function snapshotPlayer(
  player: PlayerState,
): DecisionPlayerSnapshot {
  return {
    id: player.id,
    hand: cloneCards(player.hand),
    ...(player.shiSanLanWait && { shiSanLanWait: { ...player.shiSanLanWait } }),
    pengArea: cloneCards(player.pengArea),
    gangArea: cloneGangArea(player.gangArea),
    isBaoTing: player.isBaoTing,
    ...(player.shiSanLanWait && { shiSanLan: true as const }),
    hasBaoTing: player.hasBaoTing,
    hasTongXingZheng: player.gangArea.length > 0,
  };
}

function snapshotOpponent(
  player: PlayerState,
): PublicPlayerSnapshot {
  return {
    id: player.id,
    handCount: player.hand.length,
    pengArea: cloneCards(player.pengArea),
    gangArea: cloneGangArea(player.gangArea),
    isBaoTing: player.isBaoTing,
    ...(player.shiSanLanWait && { shiSanLan: true as const }),
    hasBaoTing: player.hasBaoTing,
    hasTongXingZheng: player.gangArea.length > 0,
  };
}

function createDecisionContext(context: GameContext): DecisionContext {
  const { table } = context;
  if (table.currentPhase === 'exchange') return {kind:'opening_exchange'};
  if (table.currentPhase === 'response') {
    if (!table.lastDiscard) {
      throw new Error('响应阶段缺少待响应弃牌，无法生成决策快照');
    }
    return {
      kind: 'discard_response',
      ...(table.pendingBuGang ? {robbingKong: true as const} : {}),
      discard: {
        playerId: table.currentPlayer,
        card: cloneCard(table.lastDiscard),
      },
    };
  }

  return {
    kind: 'self_turn',
    drawnCard: table.lastDrawn ? cloneCard(table.lastDrawn) : null,
  };
}

function snapshotAction(action: Action, context: DecisionContext): DecisionAction {
  switch (action.type) {
    case 'exchange': return {type:'exchange', cards:cloneCards(action.cards)};
    case 'discard':
      return { type: 'discard', card: cloneCard(action.card) };
    case 'peng': {
      const respondingTo = responseReference(context);
      return {
        type: 'peng',
        discard: cloneCard(respondingTo.card),
        respondingTo,
      };
    }
    case 'ming_gang': {
      const respondingTo = responseReference(context);
      return {
        type: 'ming_gang',
        discard: cloneCard(respondingTo.card),
        respondingTo,
      };
    }
    case 'an_gang':
      return {
        type: 'an_gang',
        cards: action.cards.map(cloneCard) as [Card, Card, Card, Card],
      };
    case 'bu_gang':
      return { type: 'bu_gang', card: cloneCard(action.card) };
    case 'hu':
      if (context.kind === 'discard_response') {
        return {
          type: 'hu',
          card: cloneCard(context.discard.card),
          source: 'discard',
          ...(context.robbingKong ? {robbingKong: true as const} : {}),
          fromPlayer: context.discard.playerId,
        };
      }
      if (context.kind !== 'self_turn' || !context.drawnCard) {
        throw new Error('自摸胡动作缺少刚摸到的牌，无法生成决策快照');
      }
      return {
        type: 'hu',
        card: cloneCard(context.drawnCard),
        source: 'self_draw',
      };
    case 'bao_ting':
      return { ...action, card: cloneCard(action.card) };
    case 'pass':
      return { type: 'pass' };
  }
}

function responseReference(context: DecisionContext): DiscardReference {
  if (context.kind !== 'discard_response') {
    throw new Error('碰或明杠动作只能出现在弃牌响应阶段');
  }
  return {
    playerId: context.discard.playerId,
    card: cloneCard(context.discard.card),
  };
}

export function createDecisionSnapshot(
  context: GameContext,
  playerId: PlayerId,
  available: Action[],
  decisionId: number,
  enabledPatterns?: DecisionSnapshot['enabledPatterns'],
): DecisionSnapshot {
  const phase = context.table.currentPhase;
  if (phase !== 'discard' && phase !== 'response' && phase !== 'exchange') {
    throw new Error(`阶段 ${phase} 不会请求玩家决策`);
  }

  const self = context.players.find(player => player.id === playerId);
  if (!self) {
    throw new Error(`找不到玩家 ${playerId}`);
  }

  const decisionContext = createDecisionContext(context);
  const discardsByPlayer = { 0: [], 1: [], 2: [], 3: [] } as Record<PlayerId, Card[]>;
  for (const player of context.players) {
    discardsByPlayer[player.id] = cloneCards(player.discardHistory);
  }

  return {
    gameRules: context.table.gameRules,
    snapshotVersion: phase === 'exchange' ? EXCHANGE_SNAPSHOT_VERSION : DECISION_SNAPSHOT_VERSION,
    ...(phase === 'exchange' && context.table.openingExchange ? {openingExchange:{...context.table.openingExchange.rules}} : {}),
    decisionId,
    playerId,
    dealer: context.table.dealer,
    currentPlayer: context.table.currentPlayer,
    phase: phase as DecisionPhase,
    turnCount: context.table.turnCount,
    wallRemaining: context.table.wall.length,
    ...(enabledPatterns ? { enabledPatterns: { ...enabledPatterns } } : {}),
    self: snapshotPlayer(self),
    opponents: context.players
      .filter(player => player.id !== playerId)
      .map(player => snapshotOpponent(player)),
    discardsByPlayer,
    decisionContext,
    availableActions: available.map(action => snapshotAction(action, decisionContext)),
  };
}
