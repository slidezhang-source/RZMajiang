import type { Action, ActionExecutionResult } from '../Engine/types/action';
import type { Card } from '../Engine/types/card';
import type {
  GangType,
  PlayerId,
  SettlementResult,
} from '../Engine/types/game';
import type {
  DecisionAction,
  DecisionContext,
  DecisionSnapshot,
} from '../Engine/types/snapshot';
import type { AgentStrategyProfile } from '../Engine/agent/types';
import type { ChickenRules } from '../Engine/config/chicken';
import type { ScoringRules } from '../Engine/config/scoring';

export const ONLINE_PROTOCOL_VERSION = 2 as const;

export type RoomStatus = 'waiting' | 'playing' | 'settled' | 'closed';
export type SeatControl = 'human' | 'bot' | 'disconnect_fallback';

export interface RoomSeatView {
  trusteeship?: boolean;
  playerId: PlayerId;
  nickname: string;
  ready: boolean;
  connected: boolean;
  control: SeatControl;
  strategy: AgentStrategyProfile;
  isHost: boolean;
}

export interface RoomStateView {
  aiActionIntervalMs?: number;
  scoreLedger?: import('../Engine/types/scoreLedger').LocalScoreLedger;
  gameRules?: import('../Engine/config/game').GameRules;
  openingExchange?: import('../Engine/config/exchange').OpeningExchangeRules | null;
  scoringRules: ScoringRules;
  chickenRules: ChickenRules;
  roomId: string;
  roomCode: string;
  status: RoomStatus;
  selfPlayerId: PlayerId;
  roomRevision: number;
  seats: Array<RoomSeatView | null>;
}

export interface PublicPlayerView {
  id: PlayerId;
  handCount: number;
  pengArea: Card[];
  gangArea: DecisionSnapshot['opponents'][number]['gangArea'];
  discardHistory: Card[];
  isBaoTing: boolean;
  shiSanLan?: true;
  hasBaoTing: boolean;
  hasTongXingZheng: boolean;
}

export interface SelfPlayerView extends Omit<PublicPlayerView, 'handCount'> {
  hand: Card[];
  shiSanLanWait?: Card;
}

export interface PlayerGameView {
  activeKong?: Omit<Extract<ProjectedGameEvent, { type: 'gang' }>, 'type'> | null;
  gameRules?: import('../Engine/config/game').GameRules;
  openingExchange?: {rules:import('../Engine/config/exchange').OpeningExchangeRules;submitted:PlayerId[]};
  gameRevision: number;
  selfPlayerId: PlayerId;
  dealer: PlayerId;
  currentPlayer: PlayerId;
  phase: 'deal' | 'exchange' | 'draw' | 'discard' | 'response' | 'settlement';
  turnCount: number;
  wallRemaining: number;
  self: SelfPlayerView;
  opponents: PublicPlayerView[];
  discardPool: Card[];
  discardRecords?: import('../Engine/types/game').DiscardRecord[];
  lastDiscard: { playerId: PlayerId; card: Card } | null;
  lastDrawn: { playerId: PlayerId; card: Card } | null;
  pendingDecision: {
    decisionId: number;
    phase: DecisionSnapshot['phase'];
    context: DecisionContext;
    availableActions: DecisionAction[];
  } | null;
  settlement: SettlementResult | null;
  revealedSeed: number | null;
}

export type ProjectedGameEvent =
  | {type:'exchange_status'; rules:import('../Engine/config/exchange').OpeningExchangeRules;submitted:PlayerId[]}
  | {type:'exchange_resolved';source:'players'|'wall';direction:1|-1|2|null;outgoing:Card[];incoming:Card[];counts:Record<PlayerId,number>}
  | { type: 'bao_ting'; shiSanLan?: true; player: PlayerId; card: Card }
  | { type: 'game_started'; dealer: PlayerId; handCounts: Record<PlayerId, number>; wallRemaining: number }
  | { type: 'draw'; player: PlayerId; card?: Card; wallRemaining: number }
  | { type: 'discard'; player: PlayerId; card: Card }
  | { type: 'peng'; player: PlayerId; card: Card; fromPlayer: PlayerId }
  | { type: 'gang'; player: PlayerId; card: Card; gangType: GangType; fromPlayer?: PlayerId }
  | { type: 'hu'; player: PlayerId; card: Card; isSelfDraw: boolean; dianPaoPlayer?: PlayerId }
  | { type: 'chong_feng_ji'; player: PlayerId; card: Card }
  | { type: 'responsibility_ji'; player: PlayerId; fromPlayer: PlayerId; card: Card; claimType: 'peng' | 'ming_gang' | 'hu' }
  | { type: 'settlement'; result: SettlementResult; seed: number };

export interface ClientCommandEnvelope<T = unknown> {
  protocolVersion: typeof ONLINE_PROTOCOL_VERSION;
  type: ClientCommandType;
  roomId?: string;
  commandId: string;
  payload: T;
}

export const SUPPORTED_CLIENT_COMMANDS = [
  'create_room',
  'join_room',
  'resume_room',
  'set_ready',
  'add_bot',
  'remove_bot',
  'set_seat_strategy',
  'set_exchange_rules',
  'set_ai_interval',
  'set_trusteeship',
  'set_game_rules',
  'start_game',
  'submit_action',
  'request_sync',
  'leave_room',
  'ping',
] as const;

export type ClientCommandType = typeof SUPPORTED_CLIENT_COMMANDS[number];

export interface SetGameRulesPayload {
  rules: import('../Engine/config/game').GameRules;
  scoringRules?: ScoringRules;
  chickenRules?: ChickenRules;
}
export interface CreateRoomPayload extends Partial<SetGameRulesPayload> { nickname: string }
export interface JoinRoomPayload { roomCode: string; nickname: string }
export interface ResumeRoomPayload { roomCode: string; resumeToken: string }
export interface SetReadyPayload { ready: boolean }
export interface AddBotPayload { strategy: AgentStrategyProfile }
export interface RemoveBotPayload { playerId: PlayerId }
export interface SetSeatStrategyPayload { playerId: PlayerId; strategy: AgentStrategyProfile }
export interface SubmitActionPayload {
  decisionId: number;
  observedGameRevision?: number;
  action: Action;
}

export interface ServerMessageEnvelope<T = unknown> {
  protocolVersion: typeof ONLINE_PROTOCOL_VERSION;
  type: ServerMessageType;
  serverSeq: number;
  roomRevision?: number;
  gameRevision?: number;
  timestamp: number;
  payload: T;
}

export type ServerMessageType =
  | 'room_created'
  | 'room_joined'
  | 'room_resumed'
  | 'room_state'
  | 'state_sync'
  | 'game_event'
  | 'decision_required'
  | 'command_result'
  | 'player_connection_changed'
  | 'error'
  | 'pong';

export interface RoomBindingPayload {
  roomId: string;
  roomCode: string;
  selfPlayerId: PlayerId;
  resumeToken: string;
}

export interface DecisionRequiredPayload {
  snapshot: DecisionSnapshot;
  deadline: number;
}

export interface CommandResultPayload extends ActionExecutionResult {
  commandId: string;
  duplicate?: boolean;
  syncRequired?: boolean;
}

export interface ErrorPayload {
  commandId?: string;
  code: string;
  message: string;
}

export function isClientCommandEnvelope(value: unknown): value is ClientCommandEnvelope {
  if (!value || typeof value !== 'object') return false;
  const message = value as Partial<ClientCommandEnvelope>;
  return message.protocolVersion === ONLINE_PROTOCOL_VERSION
    && typeof message.type === 'string'
    && typeof message.commandId === 'string'
    && message.commandId.length > 0
    && 'payload' in message;
}

export function sanitizeNickname(value: unknown): string {
  if (typeof value !== 'string') return '玩家';
  const normalized = value.trim().replace(/[\u0000-\u001f\u007f]/g, '');
  return normalized.slice(0, 16) || '玩家';
}
