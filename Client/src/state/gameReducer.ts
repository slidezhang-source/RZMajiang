import type { HuVariant } from '../components/huVariants';
import {activePlayerIds, type GameRules} from '@engine/config/game';
import type { Card } from '@engine/types/card';
import { cardEq, cardSort, cardName } from '@engine/types/card';
import type { Action } from '@engine/types/action';
import type { PlayerId, GangEntry, GangType, SettlementResult } from '@engine/types/game';
import type { DecisionSnapshot } from '@engine/types/snapshot';
import type { PlayerGameView } from '../../../Server/protocol';
import type { HumanPromptMode } from './interaction';
import type { SpecialChickenHighlight } from '../components/chickenHighlightState';

export interface LogEntry {
  id: number;
  player: PlayerId;
  action: string;
  card?: Card;
  /** 出牌落在该玩家牌河中的槽位。被吃走后，该槽位可由后续弃牌复用。 */
  discardPoolIndex?: number;
}

export type GameEffectKind = 'sea_draw' | 'sea_discard' | 'peng' | 'gang' | 'hu' | 'gang_shang_hua' | 'gang_shang_pao' | 'qiang_gang' | 'chong_feng_ji' | 'responsibility_ji' | 'bao_ting' | 'big_hand' | 'fan_ji' | 'catch_ji' | 'su_gua_dou' | 'score_pattern_pair' | 'score_pattern' | 'score_ji' | 'score_gang' | 'score_pair';

export interface GameEffect {
  huVariant?: HuVariant;
  gangType?: GangType;
  id: number;
  kind: GameEffectKind;
  player: PlayerId;
  card: Card;
  sourcePlayer?: PlayerId;
  detail?: string;
  pattern?: import("@engine/types/game").Pattern | import('../components/settlementEffects').CombinedPattern;
  /** 翻牌后实际生效的鸡牌，用于翻鸡动画的牌面展开。 */
  relatedCards?: Card[];
  /** 翻牌鸡与常鸡重合，按金鸡表现。 */
  isGold?: boolean;
  /** 先揭示实际翻牌，再逐一揭示翻牌鸡。 */
  fanJiStage?: 'flipped' | 'chicken' | 'sequence';
  /** 捉鸡阶段中需要使用金鸡双重标记的牌种。 */
  goldCards?: Card[];
  settlement?: SettlementResult;
}

let logIdCounter = 0;

export const DEFAULT_SELF_PLAYER_ID: PlayerId = 0;

export interface PlayerView {
  id: PlayerId;
  name: string;
  handCount: number;
  hand: Card[] | null;
  pengCards: Card[];
  gangEntries: GangEntry[];
  discards: Card[];
  lastDiscard: Card | null;
  isHuman: boolean;
  /** 已公开的报听声明；不等同于根据暗手推算的听牌状态。 */
  isBaoTing?: boolean;
  shiSanLan?: true;
  shiSanLanWait?: Card;
}

export interface PendingDiscard {
  playerId: PlayerId;
  card: Card;
  status: 'waiting' | 'returning';
}

export interface UIState {
  opening?: { dealer: PlayerId; seed: number };
  wallTailDraws?: number;
  gameRules?: GameRules;
  exchange: {rules:import('@engine/config/exchange').OpeningExchangeRules;submitted:PlayerId[]} | null;
  exchangeAnimation: {source:'players'|'wall';direction:1|-1|2|null;counts:Record<PlayerId,number>;kept:Card[];originalHand:Card[];outgoing:Card[];incoming:Card[]} | null;
  phase: 'idle' | 'dealing' | 'playing' | 'settlement';
  selfPlayerId: PlayerId;
  players: PlayerView[];
  selectedCardIndex: number | null;
  availableActions: Action[];
  decisionId: number | null;
  /** 单调递增的交互请求版本；跨重开保留，避免复用上一局的本地选择。 */
  promptRevision: number;
  promptMode: HumanPromptMode;
  waitingForHuman: boolean;
  discardPool: Card[];
  /** 刚打出、仍处在碰杠胡响应窗口中的牌。 */
  pendingDiscard: PendingDiscard | null;
  currentPlayer: PlayerId | null;
  wallRemaining: number;
  lastDrawnIndex: number | null;
  logEntries: LogEntry[];
  /** Earlier discards are already on the table when a local round is restored. */
  restoredThroughLogId?: number;
  publicDiscardRecords?: import('@engine/types/game').DiscardRecord[];
  snapshots: DecisionSnapshot[];
  settlement: SettlementResult | null;
  /** 确认后的牌局特效按顺序播放，避免同时发生时互相遮挡。 */
  gameEffects: GameEffect[];
  /** 正在等待补摸、出牌及响应的杠牌。 */
  activeKong: GameEffect | null;
  /** 本局唯一成立的冲锋鸡或责任鸡，用于持续标记对应的那一张牌。 */
  specialChicken: SpecialChickenHighlight | null;
}

export type UIAction =
  | {type:'EXCHANGE_STATUS'; rules:import('@engine/config/exchange').OpeningExchangeRules;submitted:PlayerId[]}
  | {type:'EXCHANGE_RESOLVED'; source:'players'|'wall';direction:1|-1|2|null;counts:Record<PlayerId,number>;hands?:Record<PlayerId,Card[]>;outgoing?:Card[];incoming?:Card[]}
  | {type:'END_EXCHANGE_ANIMATION'}
  | { type: 'BEGIN_DEAL'; seed?: number; gameRules?: GameRules; dealer: PlayerId; wallSize: number }
  | { type: 'DEAL_BATCH'; player: PlayerId; cards: Card[] }
  | { type: 'INIT_GAME'; hands: Record<PlayerId, Card[]>; wallRemaining: number; dealer: PlayerId }
  | { type: 'DRAW'; player: PlayerId; card: Card }
  | { type: 'DISCARD'; player: PlayerId; card: Card }
  | { type: 'CLAIM_PENDING_DISCARD' }
  | { type: 'PENG'; player: PlayerId; card: Card }
  | { type: 'GANG'; player: PlayerId; card: Card; gangType: string; fromPlayer?: PlayerId }
  | { type: 'DECLARE_BAO_TING'; player: PlayerId; shiSanLan?: true; shiSanLanWait?: Card }
  | { type: 'ACTION_REQUEST'; player: PlayerId; decisionId: number; available: Action[]; mode: Exclude<HumanPromptMode, null> }
  | { type: 'SELECT_CARD'; index: number | null }
  | { type: 'ACTION_DONE' }
  | { type: 'DEBUG_SWAP_CARD'; player: PlayerId; index: number; card: Card }
  | { type: 'SETTLE'; result: SettlementResult }
  | { type: 'LOG_EVENT'; player: PlayerId; action: string; card?: Card; beforeOnlineSync?: boolean }
  | { type: 'RECORD_SNAPSHOT'; snapshot: DecisionSnapshot }
  | { type: 'SHOW_GAME_EFFECT'; effect: GameEffect }
  | { type: 'MARK_SPECIAL_CHICKEN'; chicken: SpecialChickenHighlight }
  | { type: 'DISMISS_GAME_EFFECT'; id: number }
  | { type: 'ONLINE_SYNC'; view: PlayerGameView }
  | { type: 'RESTORE_LOCAL_ROUND'; state: UIState }
  | { type: 'RESET' };

const PLAYER_NAMES: Record<PlayerId, string> = {
  0: '玩家A',
  1: '玩家B',
  2: '玩家C',
  3: '玩家D',
};

function playerName(id: PlayerId, selfPlayerId: PlayerId): string {
  return id === selfPlayerId ? '你' : PLAYER_NAMES[id];
}

function removeMatchingCards(hand: Card[], card: Card, count: number): Card[] {
  let removed = 0;
  return hand.filter(c => {
    if (removed < count && c.suit === card.suit && c.rank === card.rank) {
      removed++;
      return false;
    }
    return true;
  });
}

function removeClaimedDiscard(players: PlayerView[]): PlayerView[] {
  return players.map(player =>
    player.lastDiscard
      ? { ...player, discards: player.discards.slice(0, -1), lastDiscard: null }
      : player
  );
}

function removeDiscardFromPlayer(players: PlayerView[], playerId: PlayerId, card: Card): PlayerView[] {
  return players.map(player => {
    if (player.id !== playerId) return { ...player, lastDiscard: null };
    const last = player.discards.at(-1);
    return {
      ...player,
      discards: last && cardEq(last, card) ? player.discards.slice(0, -1) : player.discards,
      lastDiscard: null,
    };
  });
}

function revealSettlementHands(players: PlayerView[], result: SettlementResult): PlayerView[] {
  return players.map(player => {
    const settledPlayer = result.playerCards?.[player.id];
    if (!settledPlayer) return player;
    const hand = cardSort(settledPlayer.hand.map(card => ({ ...card })));
    return { ...player, hand, handCount: hand.length };
  });
}

export function createInitialState(selfPlayerId: PlayerId = DEFAULT_SELF_PLAYER_ID): UIState {
  return {
    exchange:null,exchangeAnimation:null,
    phase: 'idle',
    selfPlayerId,
    players: [0, 1, 2, 3].map(id => ({
      id: id as PlayerId,
      name: playerName(id as PlayerId, selfPlayerId),
      handCount: 0,
      hand: null,
      pengCards: [],
      gangEntries: [],
      discards: [],
      lastDiscard: null,
      isHuman: id === selfPlayerId,
      isBaoTing: false,
    })),
    selectedCardIndex: null,
    availableActions: [],
    decisionId: null,
    promptRevision: 0,
    promptMode: null,
    waitingForHuman: false,
    discardPool: [],
    pendingDiscard: null,
    currentPlayer: null,
    wallRemaining: 108,
    lastDrawnIndex: null,
    logEntries: [],
    snapshots: [],
    settlement: null,
    gameEffects: [],
    activeKong: null,
    specialChicken: null,
  };
}

// 胡牌事件与结算快照可先于动画到达，等最后一位杠上炮赢家接走弃牌再清场。
function settlementKong(state: UIState) {
  return state.gameEffects.some(effect => effect.kind === 'gang_shang_pao' && effect.sourcePlayer === state.activeKong?.player)
    ? state.activeKong : null;
}

function syncedKong(state: UIState, view: PlayerGameView): GameEffect | null {
  if (view.settlement) return settlementKong(state);
  const previous = state.activeKong;
  const current = view.activeKong;
  if (current === undefined) return previous?.player === view.currentPlayer ? previous : null;
  if (!current) return null;
  if (previous?.player === current.player && previous.gangType === current.gangType && cardEq(previous.card, current.card)) return previous;
  return { id: -view.gameRevision, kind: 'gang', player: current.player, card: current.card,
    gangType: current.gangType, sourcePlayer: current.fromPlayer };
}

export function gameReducer(state: UIState, action: UIAction): UIState {
  switch (action.type) {
    case 'EXCHANGE_STATUS': return {...state,exchange:{rules:action.rules,submitted:action.submitted}};
    case 'EXCHANGE_RESOLVED': {
      const kept = [...(state.players.find(p=>p.id===state.selfPlayerId)?.hand ?? [])];
      for (const card of action.outgoing ?? []) {
        const index = kept.findIndex(c=>c.suit===card.suit&&c.rank===card.rank);
        if(index>=0) kept.splice(index,1);
      }
      return {...state,exchange:null,waitingForHuman:false,promptMode:null,availableActions:[],
      exchangeAnimation:{source:action.source,direction:action.direction,counts:action.counts,kept,originalHand:state.players.find(p=>p.id===state.selfPlayerId)?.hand??[],outgoing:action.outgoing??[],incoming:action.incoming??[]},
      players:action.hands ? state.players.map(p=>({...p,hand:p.id===state.selfPlayerId?action.hands![p.id]:p.hand,handCount:action.hands![p.id].length})) : state.players};
    }
    case 'END_EXCHANGE_ANIMATION': return {...state,exchangeAnimation:null};
    case 'BEGIN_DEAL': {
      const initial = createInitialState(state.selfPlayerId);
      return {
        ...initial,
        phase: 'dealing',
        gameRules: action.gameRules,
        players: initial.players.filter(p => activePlayerIds(action.gameRules).includes(p.id)).map(player => player.id === state.selfPlayerId
          ? { ...player, hand: [] }
          : player),
        currentPlayer: action.dealer,
        wallRemaining: action.wallSize,
        opening: action.seed !== undefined ? { dealer: action.dealer, seed: action.seed } : undefined,
        wallTailDraws: 0,
        promptRevision: state.promptRevision,
      };
    }

    case 'DEAL_BATCH': {
      const players = state.players.map(player => {
        if (player.id !== action.player) return player;
        const hand = player.hand ? [...player.hand, ...action.cards.map(card => ({ ...card }))] : null;
        return { ...player, hand, handCount: player.handCount + action.cards.length };
      });
      return {
        ...state,
        phase: 'dealing',
        players,
        currentPlayer: action.player,
        wallRemaining: Math.max(0, state.wallRemaining - action.cards.length),
      };
    }

    case 'ONLINE_SYNC': {
      const view = action.view;
      const sourceById = new Map<PlayerId, PlayerGameView['opponents'][number] | PlayerGameView['self']>([
        [view.self.id, view.self],
        ...view.opponents.map(opponent => [opponent.id, opponent] as const),
      ]);
      let selfHand = cardSort([...view.self.hand]);
      if (view.lastDrawn?.playerId === view.selfPlayerId) {
        const drawnIndex = selfHand.findIndex(card => (
          card.suit === view.lastDrawn!.card.suit && card.rank === view.lastDrawn!.card.rank
        ));
        if (drawnIndex >= 0) {
          const [drawn] = selfHand.splice(drawnIndex, 1);
          selfHand.push(drawn);
        }
      }
      let players: PlayerView[] = [...sourceById.keys()].sort().map(id => {
        const source = sourceById.get(id);
        if (!source) throw new Error(`联机牌局缺少玩家 ${id} 的视图`);
        const isSelf = id === view.selfPlayerId;
        const settledPlayer = view.settlement?.playerCards?.[id];
        const visibleHand = settledPlayer
          ? cardSort(settledPlayer.hand.map(card => ({ ...card })))
          : isSelf ? selfHand : null;
        return {
          id,
          name: playerName(id, view.selfPlayerId),
          handCount: visibleHand?.length ?? (source as PlayerGameView['opponents'][number]).handCount,
          hand: visibleHand,
          pengCards: [...source.pengArea],
          gangEntries: structuredClone(source.gangArea),
          discards: [...source.discardHistory],
          lastDiscard: view.lastDiscard?.playerId === id ? view.lastDiscard.card : null,
          isHuman: isSelf,
          isBaoTing: source.isBaoTing,
          shiSanLan: source.shiSanLan,
          shiSanLanWait: isSelf ? view.self.shiSanLanWait : undefined,
        };
      });
      const pending = view.pendingDecision;
      const isNewPrompt = Boolean(pending) && (
        !state.waitingForHuman || state.decisionId !== pending?.decisionId
      );
      let discardPool = [...view.discardPool];
      const isDiscardHu = view.settlement?.paymentType === 'dianpao' && !view.settlement.specialHu?.includes('qiang_gang')
        && view.settlement.dianPaoPlayer !== undefined
        && view.settlement.winningCard !== undefined;
      if (isDiscardHu && view.settlement?.dianPaoPlayer !== undefined && view.settlement.winningCard) {
        players = removeDiscardFromPlayer(
          players,
          view.settlement.dianPaoPlayer,
          view.settlement.winningCard,
        );
        const last = discardPool.at(-1);
        if (last && cardEq(last, view.settlement.winningCard)) discardPool = discardPool.slice(0, -1);
      }
      const pendingDiscard: PendingDiscard | null = view.lastDiscard
        ? { playerId: view.lastDiscard.playerId, card: view.lastDiscard.card, status: 'waiting' }
        : !view.settlement && state.pendingDiscard?.status === 'waiting'
          ? { ...state.pendingDiscard, status: 'returning' }
          : !view.settlement && state.pendingDiscard?.status === 'returning'
            ? state.pendingDiscard
            : null;
      return {
        ...state,
        activeKong: syncedKong(state, view),
        phase: view.settlement ? 'settlement' : 'playing',
        selfPlayerId: view.selfPlayerId,
        players,
        availableActions: pending?.availableActions ?? [],
        decisionId: pending?.decisionId ?? null,
        promptRevision: isNewPrompt ? state.promptRevision + 1 : state.promptRevision,
        promptMode: pending
          ? pending.phase
          : null,
        waitingForHuman: Boolean(pending),
        discardPool,
        pendingDiscard,
        currentPlayer: view.settlement ? null : view.currentPlayer,
        wallRemaining: view.wallRemaining,
        publicDiscardRecords: view.discardRecords,
        lastDrawnIndex: view.lastDrawn?.playerId === view.selfPlayerId ? selfHand.length - 1 : null,
        selectedCardIndex: null,
        settlement: view.settlement,
        gameRules:view.gameRules,
        exchange:view.openingExchange ?? null,
      };
    }

    case 'INIT_GAME': {
      logIdCounter = 0;
      const players = state.players.map(p => {
        const hand = action.hands[p.id];
        return {
          ...p,
          name: playerName(p.id, state.selfPlayerId),
          handCount: hand.length,
          hand: p.id === state.selfPlayerId ? cardSort([...hand]) : null,
          pengCards: [],
          gangEntries: [],
          discards: [],
          lastDiscard: null,
          isHuman: p.id === state.selfPlayerId,
          isBaoTing: false,
          shiSanLan: undefined,
          shiSanLanWait: undefined,
        };
      });
      return {
        ...state,
        phase: 'playing',
        players,
        wallRemaining: action.wallRemaining,
        discardPool: [],
        pendingDiscard: null,
        currentPlayer: action.dealer,
        selectedCardIndex: null,
        decisionId: null,
        waitingForHuman: false,
        promptMode: null,
        lastDrawnIndex: null,
        logEntries: [],
        snapshots: [],
        settlement: null,
        gameEffects: [],
        activeKong: null,
        specialChicken: null,
      };
    }

    case 'DECLARE_BAO_TING':
      return {
        ...state,
        players: state.players.map(player => player.id === action.player
          ? { ...player, isBaoTing: true, shiSanLan: action.shiSanLan,
              shiSanLanWait: player.id === state.selfPlayerId ? action.shiSanLanWait : undefined }
          : player),
        logEntries: [...state.logEntries, { id: ++logIdCounter, player: action.player, action: 'bao_ting' }],
      };

    case 'DRAW': {
      const players = state.players.map(p => {
        if (p.id !== action.player) return { ...p, lastDiscard: null };
        // 已整理的手牌保持原顺序，新摸牌单独放在最右侧。
        const newHand = p.hand ? [...p.hand, action.card] : null;
        return { ...p, handCount: p.handCount + 1, hand: newHand, lastDiscard: null };
      });
      const isSelf = action.player === state.selfPlayerId;
      const selfPlayer = isSelf
        ? players.find(player => player.id === state.selfPlayerId)
        : state.players.find(player => player.id === state.selfPlayerId);
      const lastDrawnIndex = isSelf && selfPlayer?.hand ? selfPlayer.hand.length - 1 : null;
      return {
        ...state,
        players,
        currentPlayer: action.player,
        activeKong: state.activeKong?.player === action.player ? state.activeKong : null,
        wallRemaining: state.wallRemaining - 1,
        // 杠成立到补摸之间仍有独立的动画帧，收到 DRAW 才能扣牌尾。
        wallTailDraws: players.reduce((count, p) => count + p.gangEntries.length, 0),
        lastDrawnIndex,
        pendingDiscard: state.pendingDiscard?.status === 'waiting'
          ? { ...state.pendingDiscard, status: 'returning' }
          : state.pendingDiscard,
      };
    }

    case 'DISCARD': {
      const players = state.players.map(p => {
        if (p.id !== action.player) return { ...p, lastDiscard: null };
        let newHand: Card[] | null = null;
        if (p.hand) {
          const idx = p.hand.findIndex(
            c => c.suit === action.card.suit && c.rank === action.card.rank
          );
          if (idx >= 0) {
            newHand = [...p.hand.slice(0, idx), ...p.hand.slice(idx + 1)];
            if (p.isHuman) newHand = cardSort(newHand);
          }
        }
        return {
          ...p,
          handCount: p.handCount - 1,
          hand: newHand,
          discards: [...p.discards, action.card],
          lastDiscard: action.card,
        };
      });
      return {
        ...state,
        players,
        discardPool: [...state.discardPool, action.card],
        pendingDiscard: { playerId: action.player, card: action.card, status: 'waiting' },
        lastDrawnIndex: action.player === state.selfPlayerId ? null : state.lastDrawnIndex,
        selectedCardIndex: action.player === state.selfPlayerId ? null : state.selectedCardIndex,
      };
    }

    case 'CLAIM_PENDING_DISCARD': {
      const pending = state.pendingDiscard;
      if (!pending || pending.status !== 'waiting') return state;
      const last = state.discardPool.at(-1);
      return {
        ...state,
        players: removeDiscardFromPlayer(state.players, pending.playerId, pending.card),
        discardPool: last && cardEq(last, pending.card)
          ? state.discardPool.slice(0, -1)
          : state.discardPool,
        pendingDiscard: null,
      };
    }

    case 'PENG': {
      const players = state.players.map(p => {
        if (p.id !== action.player) return p;
        let newHand: Card[] | null = null;
        if (p.hand) {
          let removed = 0;
          const filtered = p.hand.filter(c => {
            if (removed < 2 && c.suit === action.card.suit && c.rank === action.card.rank) {
              removed++;
              return false;
            }
            return true;
          });
          newHand = p.isHuman ? cardSort(filtered) : filtered;
        }
        return {
          ...p,
          handCount: p.handCount - 2,
          hand: newHand,
          pengCards: [...p.pengCards, action.card, action.card, action.card],
        };
      });
      return {
        ...state,
        activeKong: null,
        players: removeClaimedDiscard(players),
        currentPlayer: action.player,
        discardPool: state.discardPool.slice(0, -1),
        pendingDiscard: null,
      };
    }

    case 'GANG': {
      const players = state.players.map(p => {
        if (p.id !== action.player) return p;
        const gangType = action.gangType as GangType;
        const removeCount = gangType === 'an' ? 4 : gangType === 'ming' ? 3 : 1;
        let newHand: Card[] | null = null;
        if (p.hand) {
          const filtered = removeMatchingCards(p.hand, action.card, removeCount);
          newHand = p.isHuman ? cardSort(filtered) : filtered;
        }
        const pengCards = gangType === 'bu'
          ? removeMatchingCards(p.pengCards, action.card, 3)
          : p.pengCards;
        const handCount = newHand ? newHand.length : p.handCount - removeCount;
        return {
          ...p,
          handCount,
          hand: newHand,
          pengCards,
          gangEntries: [
            ...p.gangEntries,
            {
              cards: [action.card, action.card, action.card, action.card],
              type: gangType,
              ...(action.fromPlayer !== undefined ? { fromPlayer: action.fromPlayer } : {}),
            },
          ],
        };
      });
      const nextPlayers = action.gangType === 'ming' ? removeClaimedDiscard(players) : players;
      return {
        ...state,
        players: nextPlayers,
        currentPlayer: action.player,
        ...(action.gangType === 'ming' ? { discardPool: state.discardPool.slice(0, -1) } : {}),
        ...(action.gangType === 'ming' ? { pendingDiscard: null } : {}),
      };
    }

    case 'ACTION_REQUEST': {
      const isHuman = action.player === state.selfPlayerId;
      return {
        ...state,
        availableActions: isHuman ? action.available : [],
        decisionId: isHuman ? action.decisionId : null,
        promptRevision: isHuman ? state.promptRevision + 1 : state.promptRevision,
        promptMode: isHuman ? action.mode : null,
        waitingForHuman: isHuman,
      };
    }

    case 'SELECT_CARD': {
      return { ...state, selectedCardIndex: action.index };
    }

    case 'ACTION_DONE': {
      return {
        ...state,
        waitingForHuman: false,
        availableActions: [],
        decisionId: null,
        promptMode: null,
        selectedCardIndex: null,
      };
    }

    case 'DEBUG_SWAP_CARD': {
      let nextLastDrawnIndex = state.lastDrawnIndex;
      return {
        ...state,
        players: state.players.map(player => {
          if (player.id !== action.player || !player.hand || !player.hand[action.index]) return player;
          const previousLastDrawn = state.lastDrawnIndex === null
            ? null
            : player.hand[state.lastDrawnIndex] ?? null;
          const trackedLastDrawn = state.lastDrawnIndex === action.index
            ? action.card
            : previousLastDrawn;
          const hand = [...player.hand];
          hand[action.index] = { ...action.card };
          const sortedHand = cardSort(hand);
          if (player.id === state.selfPlayerId && trackedLastDrawn) {
            nextLastDrawnIndex = null;
            // 重复牌无法区分实体；统一把最右侧同名牌视作刚摸牌，保持分隔稳定。
            for (let index = sortedHand.length - 1; index >= 0; index -= 1) {
              if (cardEq(sortedHand[index]!, trackedLastDrawn)) {
                nextLastDrawnIndex = index;
                break;
              }
            }
          }
          return { ...player, hand: sortedHand };
        }),
        lastDrawnIndex: nextLastDrawnIndex,
        selectedCardIndex: null,
      };
    }

    case 'SETTLE': {
      const shouldClaimPending = action.result.paymentType === 'dianpao' && !action.result.specialHu?.includes('qiang_gang')
        && action.result.dianPaoPlayer !== undefined
        && state.pendingDiscard?.status === 'waiting';
      const settledPlayers = shouldClaimPending && state.pendingDiscard
        ? removeDiscardFromPlayer(state.players, state.pendingDiscard.playerId, state.pendingDiscard.card)
        : state.players;
      return {
        ...state,
        activeKong: settlementKong(state),
        phase: 'settlement',
        players: revealSettlementHands(settledPlayers, action.result),
        discardPool: shouldClaimPending ? state.discardPool.slice(0, -1) : state.discardPool,
        pendingDiscard: null,
        settlement: action.result,
        currentPlayer: null,
        waitingForHuman: false,
        availableActions: [],
        decisionId: null,
        promptMode: null,
        selectedCardIndex: null,
      };
    }

    case 'LOG_EVENT': {
      const count = action.action === 'discard'
        ? state.players.find(player => player.id === action.player)?.discards.length
        : undefined;
      // 本地先追加弃牌；服务器先发送出牌事件，再发送包含该牌的全量状态。
      const discardPoolIndex = count === undefined ? undefined : count - (action.beforeOnlineSync ? 0 : 1);
      const entry: LogEntry = {
        id: ++logIdCounter,
        player: action.player,
        action: action.action,
        card: action.card,
        ...(discardPoolIndex !== undefined && discardPoolIndex >= 0 ? { discardPoolIndex } : {}),
      };
      return {
        ...state,
        logEntries: [...state.logEntries, entry],
      };
    }

    case 'RECORD_SNAPSHOT': {
      return {
        ...state,
        snapshots: [...state.snapshots, action.snapshot],
      };
    }

    case 'SHOW_GAME_EFFECT': {
      if (action.effect.kind === 'gang') return { ...state, activeKong: action.effect };
      return {
        ...state,
        gameEffects: [...state.gameEffects, action.effect],
      };
    }

    case 'MARK_SPECIAL_CHICKEN': {
      return {
        ...state,
        specialChicken: action.chicken,
      };
    }

    case 'DISMISS_GAME_EFFECT': {
      const gameEffects = state.gameEffects.filter(effect => effect.id !== action.id);
      return {
        ...state,
        activeKong: state.settlement ? settlementKong({ ...state, gameEffects }) : state.activeKong,
        gameEffects,
      };
    }

    case 'RESTORE_LOCAL_ROUND':
      return {
        ...action.state,
        promptRevision: state.promptRevision,
        restoredThroughLogId: action.state.logEntries.at(-1)?.id,
      };

    case 'RESET': {
      logIdCounter = 0;
      return {
        ...createInitialState(state.selfPlayerId),
        promptRevision: state.promptRevision,
      };
    }

    default:
      return state;
  }
}
