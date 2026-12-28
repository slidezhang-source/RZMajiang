import type { DecisionSnapshot } from '../Engine/types/snapshot';
import type { GameContext, PlayerId, SettlementResult } from '../Engine/types/game';
import type { PlayerGameView, PublicPlayerView, SelfPlayerView } from './protocol';

function cloneCards<T>(value: T): T {
  return structuredClone(value);
}

function publicPlayer(context: GameContext, playerId: PlayerId): PublicPlayerView {
  const player = context.players[playerId];
  return {
    id: player.id,
    handCount: player.hand.length,
    pengArea: cloneCards(player.pengArea),
    gangArea: cloneCards(player.gangArea),
    discardHistory: cloneCards(context.table.discardRecords
      .filter(record => record.playerId === playerId && !record.claimType)
      .map(record => record.card)),
    isBaoTing: player.isBaoTing,
    ...(player.shiSanLanWait && { shiSanLan: true as const }),
    hasBaoTing: player.hasBaoTing,
    hasTongXingZheng: context.table.tongXingZheng.has(playerId),
  };
}

function selfPlayer(context: GameContext, playerId: PlayerId): SelfPlayerView {
  const player = context.players[playerId];
  return {
    id: player.id,
    hand: cloneCards(player.hand),
    ...(player.shiSanLanWait && { shiSanLanWait: { ...player.shiSanLanWait } }),
    pengArea: cloneCards(player.pengArea),
    gangArea: cloneCards(player.gangArea),
    discardHistory: cloneCards(context.table.discardRecords
      .filter(record => record.playerId === playerId && !record.claimType)
      .map(record => record.card)),
    isBaoTing: player.isBaoTing,
    ...(player.shiSanLanWait && { shiSanLan: true as const }),
    hasBaoTing: player.hasBaoTing,
    hasTongXingZheng: context.table.tongXingZheng.has(playerId),
  };
}

export function createPlayerGameView(options: {
  context: GameContext;
  playerId: PlayerId;
  gameRevision: number;
  pendingDecision?: DecisionSnapshot;
  settlement?: SettlementResult | null;
  revealedSeed?: number | null;
}): PlayerGameView {
  const { context, playerId } = options;
  const pending = options.pendingDecision;
  const lastUnclaimedDiscard = context.table.currentPhase === 'response'
    ? context.table.discardRecords.findLast(record => !record.claimType)
    : undefined;
  return {
    gameRules: context.table.gameRules,
    gameRevision: options.gameRevision,
    ...(context.table.openingExchange ? {openingExchange:cloneCards(context.table.openingExchange)} : {}),
    selfPlayerId: playerId,
    dealer: context.table.dealer,
    currentPlayer: context.table.currentPlayer,
    phase: context.table.currentPhase === 'idle' ? 'deal' : context.table.currentPhase,
    turnCount: context.table.turnCount,
    wallRemaining: context.table.wall.length,
    self: selfPlayer(context, playerId),
    opponents: context.players.map(p => p.id)
      .filter(id => id !== playerId)
      .map(id => publicPlayer(context, id)),
    discardRecords: structuredClone(context.table.discardRecords),
    discardPool: cloneCards(context.table.discardRecords
      .filter(record => !record.claimType)
      .map(record => record.card)),
    lastDiscard: !context.table.pendingBuGang && context.table.lastDiscard && lastUnclaimedDiscard ? {
      playerId: lastUnclaimedDiscard.playerId,
      card: cloneCards(lastUnclaimedDiscard.card),
    } : null,
    lastDrawn: context.table.lastDrawn ? {
      playerId: context.table.currentPlayer,
      card: cloneCards(context.table.lastDrawn),
    } : null,
    pendingDecision: pending ? {
      decisionId: pending.decisionId,
      phase: pending.phase,
      context: cloneCards(pending.decisionContext),
      availableActions: cloneCards(pending.availableActions),
    } : null,
    settlement: options.settlement ? cloneCards(options.settlement) : null,
    revealedSeed: options.revealedSeed ?? null,
  };
}
