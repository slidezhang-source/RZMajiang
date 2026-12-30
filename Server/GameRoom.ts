import { chooseFallbackCandidate } from '../Engine/agent/fallback';
import { AGENT_STRATEGY_PROFILES, DEFAULT_AGENT_STRATEGY } from '../Engine/agent/types';
import {validateGameRules, validateGameExchange, activePlayerIds, type GameRules} from '../Engine/config/game';
import { DEFAULT_AI_ACTION_INTERVAL_MS, isInstantAIPacing, nextAIActionTime } from '../Engine/config/aiActionPacing';
import { scoreGameFromSettlement, type LocalScoreLedger } from '../Engine/types/scoreLedger';
import { randomBytes } from 'node:crypto';
import type { AgentStrategyProfile } from '../Engine/agent/types';
import type { PlayerId } from '../Engine/types/game';
import type { DecisionSnapshot } from '../Engine/types/snapshot';
import {validateOpeningExchange,type OpeningExchangeRules} from '../Engine/config/exchange';
import { validateChickenRules, createChickenRules, DEFAULT_CHICKEN_RULES, type ChickenRules, type ChickenRulesOverrides } from '../Engine/config/chicken';
import { validateScoringRules, createScoringRules, DEFAULT_SCORING_RULES, type ScoringRules, type ScoringRulesOverrides } from '../Engine/config/scoring';
import { GameSession } from './GameSession';
import {
  ONLINE_PROTOCOL_VERSION,
  type CommandResultPayload,
  type PlayerGameView,
  type ProjectedGameEvent,
  type RoomBindingPayload,
  type RoomSeatView,
  type RoomStateView,
  type RoomStatus,
  type ServerMessageEnvelope,
  type ServerMessageType,
  type SubmitActionPayload,
} from './protocol';

export interface RoomConnection {
  id: string;
  send(message: ServerMessageEnvelope): void;
}

interface RoomSeat {
  trusteeship?: boolean;
  playerId: PlayerId;
  stableSeatId: string;
  nickname: string;
  resumeToken: string;
  ready: boolean;
  connection: RoomConnection | null;
  control: 'human' | 'bot' | 'disconnect_fallback';
  strategy: AgentStrategyProfile;
  serverSeq: number;
  processedCommands: Map<string, CommandResultPayload>;
}

export interface GameRoomOptions {
  decisionTimeoutMs?: number;
  disconnectGraceMs?: number;
  fallbackProfile?: AgentStrategyProfile;
  now?: () => number;
  gameRules?: GameRules;
  scoringRules?: ScoringRulesOverrides;
  chickenRules?: ChickenRulesOverrides;
}

export class GameRoom {
  private aiActionIntervalMs = DEFAULT_AI_ACTION_INTERVAL_MS;
  private nextBotTime = 0;
  private readonly ledger: LocalScoreLedger = {version: 1, games: []};

  setAIInterval(playerId: PlayerId, value: unknown): void {
    this.requireHostWaiting(playerId);
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 5000) throw new Error('人机响应间隔须在 0 到 5 秒之间');
    this.aiActionIntervalMs = Math.round(value);
    this.roomRevision++;
    this.broadcastRoomState();
  }

  setTrusteeship(playerId: PlayerId, enabled: unknown): void {
    const seat = this.requireSeat(playerId);
    if (this.status !== 'playing' || typeof enabled !== 'boolean') throw new Error('当前无法切换托管');
    seat.trusteeship = enabled;
    this.roomRevision++;
    this.broadcastRoomState();
    const pending = this.game?.getPendingDecision(playerId);
    if (pending) this.offerDecision(pending, this.game!.getGameRevision());
  }

  private gameRules: GameRules;
  setGameRules(playerId: PlayerId, value: unknown, scores?: unknown, chickens?: unknown): void {
    this.requireHostWaiting(playerId);
    const rules = validateGameRules(value);
    validateGameExchange(rules, this.openingExchange);
    const count = activePlayerIds(rules).length;
    if (this.seats.slice(count).some(Boolean)) throw new Error('请先移除超出新模式人数的座位');
    const scoring = scores === undefined ? this.scoringRules : validateScoringRules(scores);
    const chicken = chickens === undefined ? this.chickenRules : validateChickenRules(chickens);
    this.scoringRules = scoring;
    this.chickenRules = chicken;
    this.gameRules = rules;
    this.seats.length = count;
    for (let i = 0; i < count; i++) this.seats[i] ??= null;
    for (const seat of this.seats) if (seat?.control === 'human') seat.ready = false;
    this.roomRevision++;
    this.broadcastRoomState();
  }

  private openingExchange:OpeningExchangeRules|null=null;
  setExchangeRules(playerId:PlayerId, value:unknown):void {
    this.requireHostWaiting(playerId);
    const exchange = validateOpeningExchange(value);
    validateGameExchange(this.gameRules, exchange);
    this.openingExchange=exchange;
    for(const seat of this.seats) if(seat?.control==='human')seat.ready=false;
    this.roomRevision++;
    this.broadcastRoomState();
  }
  readonly roomId = randomId(18);
  private readonly seats: Array<RoomSeat | null> = [null, null, null, null];
  private readonly decisionTimers = new Map<PlayerId, ReturnType<typeof setTimeout>>();
  private readonly now: () => number;
  private readonly decisionTimeoutMs: number;
  private readonly disconnectGraceMs: number;
  private readonly fallbackProfile: AgentStrategyProfile;
  private scoringRules: ScoringRules;
  private chickenRules: ChickenRules;
  private roomRevision = 0;
  private status: RoomStatus = 'waiting';
  private hostPlayerId: PlayerId = 0;
  private game: GameSession | null = null;

  constructor(
    readonly roomCode: string,
    hostConnection: RoomConnection,
    hostNickname: string,
    options: GameRoomOptions = {},
  ) {
    this.now = options.now ?? Date.now;
    this.decisionTimeoutMs = Math.max(100, options.decisionTimeoutMs ?? 90_000);
    this.disconnectGraceMs = Math.max(0, options.disconnectGraceMs ?? 15_000);
    this.fallbackProfile = options.fallbackProfile ?? DEFAULT_AGENT_STRATEGY;
    this.scoringRules = options.scoringRules ? createScoringRules(options.scoringRules) : DEFAULT_SCORING_RULES;
    this.chickenRules = options.chickenRules ? createChickenRules(options.chickenRules) : DEFAULT_CHICKEN_RULES;
    this.gameRules = validateGameRules(options.gameRules);
    this.seats.length = activePlayerIds(this.gameRules).length;
    this.seats[0] = this.createSeat(0, hostConnection, hostNickname);
    this.roomRevision = 1;
  }

  getStatus(): RoomStatus {
    return this.status;
  }

  getOccupiedCount(): number {
    return this.seats.filter(Boolean).length;
  }

  getConnectionPlayer(connectionId: string): PlayerId | undefined {
    return this.seats.find(seat => seat?.connection?.id === connectionId)?.playerId;
  }

  createHostBinding(): RoomBindingPayload {
    return this.bindingFor(0);
  }

  announceHostBinding(): void {
    const binding = this.bindingFor(0);
    this.send(0, 'room_created', binding);
    this.sendRoomState(0);
  }

  join(connection: RoomConnection, nickname: string): RoomBindingPayload {
    if (this.status !== 'waiting') throw new Error('牌局已经开始，不能加入新玩家');
    if (this.getConnectionPlayer(connection.id) !== undefined) throw new Error('连接已经加入房间');
    const playerId = this.seats.findIndex(seat => seat === null);
    if (playerId < 0) throw new Error('房间已满');
    this.seats[playerId] = this.createSeat(playerId as PlayerId, connection, nickname);
    this.roomRevision += 1;
    const binding = this.bindingFor(playerId as PlayerId);
    this.send(playerId as PlayerId, 'room_joined', binding);
    this.broadcastRoomState();
    return binding;
  }

  resume(connection: RoomConnection, resumeToken: string): RoomBindingPayload {
    const seat = resumeToken
      ? this.seats.find(candidate => candidate?.resumeToken === resumeToken && candidate.control !== 'bot')
      : null;
    if (!seat) throw new Error('重连凭证无效');
    seat.connection = connection;
    seat.control = 'human';
    seat.resumeToken = randomId(32);
    this.clearDecisionTimer(seat.playerId);
    this.roomRevision += 1;
    const binding = this.bindingFor(seat.playerId);
    this.send(seat.playerId, 'room_resumed', binding);
    this.broadcastConnectionChanged(seat.playerId, true);
    this.broadcastRoomState();
    this.syncPlayer(seat.playerId);
    const pending = this.game?.getPendingDecision(seat.playerId);
    if (pending) this.offerDecision(pending, this.game!.getGameRevision());
    return binding;
  }

  setReady(playerId: PlayerId, ready: boolean): void {
    this.requireSeat(playerId);
    if (this.status === 'settled') {
      this.status = 'waiting';
      this.game = null;
      for (const seat of this.seats) {
        if (seat) seat.ready = seat.control === 'bot';
      }
    } else if (this.status !== 'waiting') {
      throw new Error('牌局进行中不能修改准备状态');
    }
    this.seats[playerId]!.ready = ready;
    this.roomRevision += 1;
    this.broadcastRoomState();
  }

  addBot(playerId: PlayerId, strategy: AgentStrategyProfile = DEFAULT_AGENT_STRATEGY): void {
    this.requireHostWaiting(playerId);
    const resolvedStrategy = requireStrategy(strategy);
    const botPlayerId = this.seats.findIndex(seat => seat === null);
    if (botPlayerId < 0) throw new Error('房间已满');
    this.seats[botPlayerId] = this.createBotSeat(botPlayerId as PlayerId, resolvedStrategy);
    this.roomRevision += 1;
    this.broadcastRoomState();
  }

  removeBot(playerId: PlayerId, botPlayerId: PlayerId): void {
    this.requireHostWaiting(playerId);
    const seat = this.requireSeat(botPlayerId);
    if (seat.control !== 'bot') throw new Error('只能移除人机玩家');
    this.seats[botPlayerId] = null;
    this.clearDecisionTimer(botPlayerId);
    this.roomRevision += 1;
    this.broadcastRoomState();
  }

  setSeatStrategy(playerId: PlayerId, targetPlayerId: PlayerId, strategy: AgentStrategyProfile): void {
    const actor = this.requireSeat(playerId);
    const target = this.requireSeat(targetPlayerId);
    const resolvedStrategy = requireStrategy(strategy);
    if (targetPlayerId === playerId && actor.control !== 'bot') {
      target.strategy = resolvedStrategy;
    } else {
      this.requireHostWaiting(playerId);
      if (target.control !== 'bot') throw new Error('房主只能配置人机玩家的策略');
      target.strategy = resolvedStrategy;
    }
    this.roomRevision += 1;
    this.broadcastRoomState();
  }

  startGame(playerId: PlayerId): void {
    if (playerId !== this.hostPlayerId) throw new Error('只有房主可以开始游戏');
    if (this.status !== 'waiting') throw new Error('房间当前不能开始游戏');
    if (this.getOccupiedCount() !== this.seats.length) throw new Error(`需要${this.seats.length}名玩家才能开始`);
    if (this.seats.some(seat => seat && seat.playerId !== this.hostPlayerId && !seat.ready)) throw new Error('其他玩家准备后才能开始');

    this.nextBotTime = 0;
    this.status = 'playing';
    this.roomRevision += 1;
    this.game = new GameSession({
      playerIds: () => this.occupiedPlayerIds(),
      sendGameEvent: (recipient, event, revision) => this.sendGameEvent(recipient, event, revision),
      sendState: (recipient, view) => this.sendState(recipient, view),
      decisionRequired: (snapshot, revision) => this.offerDecision(snapshot, revision),
    }, {
      openingExchange: this.openingExchange,
      gameRules: this.gameRules,
      scoringRules: this.scoringRules,
      chickenRules: this.chickenRules,
    });
    this.broadcastRoomState();
    this.game.start(randomBytes(4).readUInt32LE(0));
  }

  submitAction(
    playerId: PlayerId,
    commandId: string,
    payload: SubmitActionPayload,
  ): CommandResultPayload {
    const seat = this.requireSeat(playerId);
    const duplicate = seat.processedCommands.get(commandId);
    if (duplicate) {
      const result = { ...duplicate, duplicate: true };
      this.send(playerId, 'command_result', result);
      return result;
    }
    if (!this.game || this.status !== 'playing') {
      const result: CommandResultPayload = { commandId, accepted: false, reason: 'invalid_phase' };
      seat.processedCommands.set(commandId, result);
      this.send(playerId, 'command_result', result);
      return result;
    }

    const syncRequired = payload.observedGameRevision !== undefined
      && payload.observedGameRevision !== this.game.getGameRevision();
    const execution = this.game.submitAction(playerId, payload.decisionId, payload.action);
    const result: CommandResultPayload = { commandId, ...execution, ...(syncRequired ? { syncRequired } : {}) };
    seat.processedCommands.set(commandId, result);
    trimCommandCache(seat.processedCommands);
    if (execution.accepted && !this.game.getPendingDecision(playerId)) this.clearDecisionTimer(playerId);
    this.send(playerId, 'command_result', result);
    if (syncRequired) this.syncPlayer(playerId);
    return result;
  }

  requestSync(playerId: PlayerId): void {
    this.sendRoomState(playerId);
    this.syncPlayer(playerId);
  }

  disconnect(connectionId: string): void {
    const seat = this.seats.find(candidate => candidate?.connection?.id === connectionId);
    if (!seat) return;
    seat.connection = null;
    seat.control = 'disconnect_fallback';
    this.roomRevision += 1;
    this.broadcastConnectionChanged(seat.playerId, false);
    this.broadcastRoomState();
    const pending = this.game?.getPendingDecision(seat.playerId);
    if (pending) this.scheduleFallback(pending, this.disconnectGraceMs);
  }

  leave(playerId: PlayerId): void {
    const seat = this.requireSeat(playerId);
    if (this.status === 'waiting') {
      this.seats[playerId] = null;
      this.clearDecisionTimer(playerId);
      if (playerId === this.hostPlayerId) {
        const nextHost = this.seats.find(candidate => candidate && candidate.control !== 'bot');
        if (nextHost) this.hostPlayerId = nextHost.playerId;
        else this.status = 'closed';
      }
      this.roomRevision += 1;
      this.broadcastRoomState();
      return;
    }
    if (seat.connection) this.disconnect(seat.connection.id);
  }

  sendRoomState(playerId: PlayerId): void {
    this.send(playerId, 'room_state', this.roomStateFor(playerId));
  }

  sendError(playerId: PlayerId, payload: { commandId?: string; code: string; message: string }): void {
    this.send(playerId, 'error', payload);
  }

  sendPong(playerId: PlayerId, payload: unknown): void {
    this.send(playerId, 'pong', payload);
  }

  private offerDecision(snapshot: DecisionSnapshot, gameRevision: number): void {
    const seat = this.requireSeat(snapshot.playerId);
    this.clearDecisionTimer(snapshot.playerId);
    if (snapshot.availableActions.length === 1 && snapshot.availableActions[0]?.type === 'pass') {
      queueMicrotask(() => this.executeFallback(snapshot, seat.strategy));
      return;
    }
    if (seat.control === 'bot' || seat.trusteeship) {
      const profile = seat.strategy;
      if (snapshot.availableActions.some(isInstantAIPacing)
        && isInstantAIPacing(chooseFallbackCandidate(snapshot, profile).action)) {
        const control = seat.control;
        queueMicrotask(() => {
          if (seat.control === control && (control === 'bot' || seat.trusteeship)) {
            this.executeFallback(snapshot, profile);
          }
        });
        return;
      }
      const now = this.now();
      this.nextBotTime = nextAIActionTime(now, this.nextBotTime, this.aiActionIntervalMs);
      this.scheduleFallback(snapshot, this.nextBotTime - now);
      return;
    }
    if (!seat.connection || seat.control === 'disconnect_fallback') {
      this.scheduleFallback(snapshot, seat.connection ? 0 : this.disconnectGraceMs);
      return;
    }
    const deadline = this.now() + this.decisionTimeoutMs;
    this.send(snapshot.playerId, 'decision_required', { snapshot, deadline }, gameRevision);
    this.scheduleFallback(snapshot, this.decisionTimeoutMs);
  }

  private scheduleFallback(snapshot: DecisionSnapshot, delay: number): void {
    this.clearDecisionTimer(snapshot.playerId);
    const timer = setTimeout(() => {
      const profile = this.seats[snapshot.playerId]?.strategy ?? this.fallbackProfile;
      this.executeFallback(snapshot, profile);
    }, delay);
    timer.unref?.();
    this.decisionTimers.set(snapshot.playerId, timer);
  }

  private executeFallback(snapshot: DecisionSnapshot, profile?: AgentStrategyProfile): void {
    const current = this.game?.getPendingDecision(snapshot.playerId);
    if (!this.game || !current || current.decisionId !== snapshot.decisionId) return;
    this.clearDecisionTimer(snapshot.playerId);
    this.game.submitFallback(snapshot.playerId, snapshot.decisionId, profile ?? this.fallbackProfile);
  }

  private sendGameEvent(playerId: PlayerId, event: ProjectedGameEvent, gameRevision: number): void {
    const settledNow = event.type === 'settlement' && this.status !== 'settled';
    if (settledNow) {
      for (const id of this.decisionTimers.keys()) this.clearDecisionTimer(id);
      this.ledger.games.push(scoreGameFromSettlement(String(this.ledger.games.length + 1), event.seed, event.result, this.now()));
      this.status = 'settled';
      this.roomRevision += 1;
    }
    this.send(playerId, 'game_event', event, gameRevision);
    if (settledNow) {
      queueMicrotask(() => this.broadcastRoomState());
    }
  }

  private sendState(playerId: PlayerId, view: PlayerGameView): void {
    this.send(playerId, 'state_sync', view, view.gameRevision);
  }

  private syncPlayer(playerId: PlayerId): void {
    if (!this.game) return;
    this.sendState(playerId, this.game.getPlayerView(playerId));
  }

  private send<T>(
    playerId: PlayerId,
    type: ServerMessageType,
    payload: T,
    gameRevision = this.game?.getGameRevision(),
  ): void {
    const seat = this.requireSeat(playerId);
    if (!seat.connection) return;
    seat.serverSeq += 1;
    seat.connection.send({
      protocolVersion: ONLINE_PROTOCOL_VERSION,
      type,
      serverSeq: seat.serverSeq,
      roomRevision: this.roomRevision,
      ...(gameRevision === undefined ? {} : { gameRevision }),
      timestamp: this.now(),
      payload,
    });
  }

  private broadcastRoomState(): void {
    for (const playerId of this.occupiedPlayerIds()) this.sendRoomState(playerId);
  }

  private broadcastConnectionChanged(playerId: PlayerId, connected: boolean): void {
    for (const recipient of this.occupiedPlayerIds()) {
      this.send(recipient, 'player_connection_changed', { playerId, connected });
    }
  }

  private roomStateFor(selfPlayerId: PlayerId): RoomStateView {
    const rules = this.game?.getRuleConfiguration() ?? {
      scoringRules: this.scoringRules,
      chickenRules: this.chickenRules,
    };
    return {
      roomId: this.roomId,
      roomCode: this.roomCode,
      status: this.status,
      selfPlayerId,
      roomRevision: this.roomRevision,
      aiActionIntervalMs: this.aiActionIntervalMs,
      scoreLedger: this.ledger,
      gameRules: structuredClone(this.gameRules),
      openingExchange:this.openingExchange ? {...this.openingExchange} : null,
      ...structuredClone(rules),
      seats: this.seats.map(seat => seat ? this.seatView(seat) : null),
    };
  }

  private seatView(seat: RoomSeat): RoomSeatView {
    return {
      playerId: seat.playerId,
      nickname: seat.nickname,
      ready: seat.ready,
      connected: Boolean(seat.connection),
      control: seat.control,
      trusteeship: Boolean(seat.trusteeship),
      strategy: seat.strategy,
      isHost: seat.playerId === this.hostPlayerId,
    };
  }

  private createSeat(playerId: PlayerId, connection: RoomConnection, nickname: string): RoomSeat {
    return {
      playerId,
      stableSeatId: randomId(18),
      nickname,
      resumeToken: randomId(32),
      ready: false,
      connection,
      control: 'human',
      strategy: this.fallbackProfile,
      serverSeq: 0,
      processedCommands: new Map(),
    };
  }

  private createBotSeat(playerId: PlayerId, strategy: AgentStrategyProfile): RoomSeat {
    return {
      playerId,
      stableSeatId: randomId(18),
      nickname: `人机${String.fromCharCode(65 + playerId)}`,
      resumeToken: '',
      ready: true,
      connection: null,
      control: 'bot',
      strategy,
      serverSeq: 0,
      processedCommands: new Map(),
    };
  }

  private bindingFor(playerId: PlayerId): RoomBindingPayload {
    const seat = this.requireSeat(playerId);
    return {
      roomId: this.roomId,
      roomCode: this.roomCode,
      selfPlayerId: playerId,
      resumeToken: seat.resumeToken,
    };
  }

  private occupiedPlayerIds(): PlayerId[] {
    return this.seats.filter((seat): seat is RoomSeat => seat !== null).map(seat => seat.playerId);
  }

  private requireSeat(playerId: PlayerId): RoomSeat {
    const seat = this.seats[playerId];
    if (!seat) throw new Error('座位不存在');
    return seat;
  }

  private clearDecisionTimer(playerId: PlayerId): void {
    const timer = this.decisionTimers.get(playerId);
    if (timer) clearTimeout(timer);
    this.decisionTimers.delete(playerId);
  }

  private requireHostWaiting(playerId: PlayerId): void {
    if (playerId !== this.hostPlayerId) throw new Error('只有房主可以管理人机玩家');
    if (this.status !== 'waiting') throw new Error('牌局开始后不能调整人机玩家');
  }
}

function randomId(bytes: number): string {
  return randomBytes(bytes).toString('base64url');
}

function trimCommandCache(cache: Map<string, CommandResultPayload>): void {
  while (cache.size > 128) cache.delete(cache.keys().next().value!);
}

function requireStrategy(value: AgentStrategyProfile): AgentStrategyProfile {
  if (AGENT_STRATEGY_PROFILES.some(profile => profile === value)) return value;
  throw new Error('不支持的人机策略');
}
